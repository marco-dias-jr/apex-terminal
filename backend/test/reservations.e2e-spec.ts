import { execFileSync } from 'node:child_process';
import { existsSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/infra/database/prisma/prisma.service';
import { resetEnvCache } from '../src/infra/env/env';
import { SlotNotAvailableError } from '../src/modules/reservations/domain/reservation/application/errors/slot-not-available.error';
import { ReservationRepository } from '../src/modules/reservations/domain/reservation/application/repositories/reservation.repository';

const TEST_DB_PATH = resolve(__dirname, '../prisma/test-e2e.db');

function futureSlotIso(daysAhead: number, hour: number, minute: 0 | 30 = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
}

describe('Reservations HTTP Integration (E2E with SQLite + Partial Unique Index)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let reservationRepository: ReservationRepository;
  let agentToken: string;
  let viewerToken: string;
  const slotId = 'eeee1111-1111-4111-8111-111111111111';

  beforeAll(async () => {
    if (existsSync(TEST_DB_PATH)) {
      unlinkSync(TEST_DB_PATH);
    }

    process.env.DATABASE_URL = 'file:./test-e2e.db';
    process.env.JWT_SECRET = 'integration-test-jwt-secret-key-2026';
    process.env.JWT_EXPIRES_IN = '1h';
    resetEnvCache();

    const prismaBin = resolve(
      __dirname,
      '../node_modules/.bin',
      process.platform === 'win32' ? 'prisma.cmd' : 'prisma',
    );

    execFileSync(prismaBin, ['migrate', 'deploy'], {
      cwd: resolve(__dirname, '..'),
      env: process.env,
      stdio: 'pipe',
      shell: process.platform === 'win32',
    });

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    prisma = app.get(PrismaService);
    reservationRepository = app.get(ReservationRepository);

    const [agentHash, viewerHash] = await Promise.all([
      bcrypt.hash('Test@Agent2026', 6),
      bcrypt.hash('Test@Viewer2026', 6),
    ]);

    await prisma.user.createMany({
      data: [
        {
          id: 'dddd1111-1111-4111-8111-111111111111',
          name: 'Agent Test',
          email: 'agent.e2e@apexterminal.com',
          passwordHash: agentHash,
          role: 'AGENT',
        },
        {
          id: 'dddd2222-2222-4222-8222-222222222222',
          name: 'Viewer Test',
          email: 'viewer.e2e@apexterminal.com',
          passwordHash: viewerHash,
          role: 'VIEWER',
        },
      ],
    });

    await prisma.slot.create({
      data: {
        id: slotId,
        code: 'VIP-E2E',
        name: 'Sala VIP E2E',
        type: 'VIP_LOUNGE',
        capacity: 10,
      },
    });

    const agentLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'agent.e2e@apexterminal.com', password: 'Test@Agent2026' })
      .expect(200);
    agentToken = agentLogin.body.accessToken;

    const viewerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'viewer.e2e@apexterminal.com', password: 'Test@Viewer2026' })
      .expect(200);
    viewerToken = viewerLogin.body.accessToken;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    for (const suffix of ['', '-journal', '-wal', '-shm']) {
      const target = `${TEST_DB_PATH}${suffix}`;
      if (existsSync(target)) {
        try {
          unlinkSync(target);
        } catch {
          // Ignore locked handle cleanup on Windows
        }
      }
    }
  });

  it('should reject unauthenticated requests with 401 and VIEWER mutations with 403', async () => {
    await request(app.getHttpServer()).get('/reservations').expect(401);

    const viewerCreate = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        slotId,
        scheduledAt: futureSlotIso(2, 10, 0),
        passenger: {
          name: 'Viewer Attempt',
          email: 'viewer@test.com',
          document: 'DOC-VIEWER',
          category: 'VIP',
        },
      })
      .expect(403);

    expect(viewerCreate.body.code).toBe('INSUFFICIENT_PERMISSION');
  });

  it('should reject invalid 30-minute granularity on POST /reservations with standardized Zod 4 error payload', async () => {
    const invalidTime = new Date();
    invalidTime.setUTCDate(invalidTime.getUTCDate() + 2);
    invalidTime.setUTCHours(10, 17, 0, 0);

    const response = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        slotId,
        scheduledAt: invalidTime.toISOString(),
        passenger: {
          name: 'Invalid Minute Passenger',
          email: 'invalid@test.com',
          document: 'DOC-INVALID',
          category: 'VIP',
        },
      })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
    expect(response.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'scheduledAt' }),
      ]),
    );
  });

  it('should create a reservation end-to-end (Controller -> UseCase -> Prisma) and complete its full lifecycle', async () => {
    const scheduledAt = futureSlotIso(3, 14, 30);

    const createdRes = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        slotId,
        scheduledAt,
        passenger: {
          name: 'Henrique Vasconcelos',
          email: 'henrique@e2e.aero',
          document: 'BR-E2E-001',
          category: 'VIP',
        },
        notes: 'Gulfstream G700 VIP handling',
      })
      .expect(201);

    const reservationId = createdRes.body.reservation.id;
    expect(createdRes.body.reservation.status).toBe('PENDING');
    expect(createdRes.body.reservation.slot.code).toBe('VIP-E2E');

    // Confirm reservation and assert ReservationConfirmedEvent handler logs structured payload
    const loggerSpy = vi.spyOn(Logger.prototype, 'log');
    const confirmedRes = await request(app.getHttpServer())
      .patch(`/reservations/${reservationId}/confirm`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(200);
    expect(confirmedRes.body.reservation.status).toBe('CONFIRMED');
    expect(loggerSpy).toHaveBeenCalledWith(
      expect.stringContaining('"event":"ReservationConfirmedEvent"'),
    );
    loggerSpy.mockRestore();

    // Check-in reservation
    const checkedInRes = await request(app.getHttpServer())
      .patch(`/reservations/${reservationId}/checkin`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(200);
    expect(checkedInRes.body.reservation.status).toBe('CHECKED_IN');

    // Complete reservation
    const completedRes = await request(app.getHttpServer())
      .patch(`/reservations/${reservationId}/complete`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(200);
    expect(completedRes.body.reservation.status).toBe('COMPLETED');

    // Verify immutability of COMPLETED reservation
    const mutateCompleted = await request(app.getHttpServer())
      .delete(`/reservations/${reservationId}`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(422);
    expect(mutateCompleted.body.code).toBe('IMMUTABLE_RESERVATION');
  });

  it('should enforce SQLite Partial Unique Index against concurrent slot confirmations and map P2002 to SlotNotAvailableError', async () => {
    const scheduledAt = futureSlotIso(4, 16, 0);

    const [firstCreate, secondCreate] = await Promise.all([
      request(app.getHttpServer())
        .post('/reservations')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          slotId,
          scheduledAt,
          passenger: {
            name: 'Race Passenger A',
            email: 'race-a@e2e.aero',
            document: 'RACE-A',
            category: 'VIP',
          },
        })
        .expect(201),
      request(app.getHttpServer())
        .post('/reservations')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          slotId,
          scheduledAt,
          passenger: {
            name: 'Race Passenger B',
            email: 'race-b@e2e.aero',
            document: 'RACE-B',
            category: 'VIP',
          },
        })
        .expect(201),
    ]);

    const idA = firstCreate.body.reservation.id as string;
    const idB = secondCreate.body.reservation.id as string;

    // Confirm A via HTTP
    await request(app.getHttpServer())
      .patch(`/reservations/${idA}/confirm`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(200);

    // Bypass application check and try saving B as CONFIRMED directly to prove SQLite Partial Unique Index blocks it
    const reservationB = await reservationRepository.findById(idB);
    expect(reservationB).not.toBeNull();
    reservationB!.confirm('dddd1111-1111-4111-8111-111111111111');

    await expect(reservationRepository.save(reservationB!)).rejects.toThrow(
      SlotNotAvailableError,
    );

    // HTTP confirmation also cleanly returns 409 Conflict
    const conflictRes = await request(app.getHttpServer())
      .patch(`/reservations/${idB}/confirm`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(409);
    expect(conflictRes.body.code).toBe('SLOT_NOT_AVAILABLE');
  });

  it('should reject invalid calendar dates, malformed UUID path params, and cancellations within the 4-hour window', async () => {
    // 1. Invalid calendar date (2026-02-30) must return 400 VALIDATION_ERROR instead of Prisma 500
    const badDateRes = await request(app.getHttpServer())
      .get('/reservations?date=2026-02-30')
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(400);
    expect(badDateRes.body.code).toBe('VALIDATION_ERROR');
    expect(badDateRes.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'date' })]),
    );

    // 2. Malformed UUID path param on :id endpoint must return 400 VALIDATION_ERROR with field 'id'
    const badIdRes = await request(app.getHttpServer())
      .get('/reservations/not-a-valid-uuid')
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(400);
    expect(badIdRes.body.code).toBe('VALIDATION_ERROR');
    expect(badIdRes.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'id' })]),
    );

    // 3. Concurrent creation by the exact same brand-new passenger document must not fail with P2002/P2003
    const [concurrentA, concurrentB] = await Promise.all([
      request(app.getHttpServer())
        .post('/reservations')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          slotId,
          scheduledAt: futureSlotIso(5, 10, 0),
          passenger: {
            name: 'Concurrent New Passenger',
            email: 'concurrent@e2e.aero',
            document: 'DOC-SAME-CONCURRENT',
            category: 'VIP',
          },
        })
        .expect(201),
      request(app.getHttpServer())
        .post('/reservations')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({
          slotId,
          scheduledAt: futureSlotIso(5, 11, 0),
          passenger: {
            name: 'Concurrent New Passenger',
            email: 'concurrent@e2e.aero',
            document: 'DOC-SAME-CONCURRENT',
            category: 'VIP',
          },
        })
        .expect(201),
    ]);
    expect(concurrentA.body.reservation.passenger.id).toBe(
      concurrentB.body.reservation.passenger.id,
    );

    // 4. Cancellation attempted < 4 hours before scheduledAt must return 422 CANCELLATION_WINDOW_EXPIRED
    const thirtyMinMs = 30 * 60 * 1000;
    const nextSlot = new Date(
      Math.ceil((Date.now() + 60 * 60 * 1000) / thirtyMinMs) * thirtyMinMs,
    );

    const nearRes = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        slotId,
        scheduledAt: nextSlot.toISOString(),
        passenger: {
          name: 'Late Cancel Passenger',
          email: 'late@e2e.aero',
          document: 'DOC-LATE-CANCEL',
          category: 'CREW',
        },
      })
      .expect(201);

    const cancelTooLate = await request(app.getHttpServer())
      .delete(`/reservations/${nearRes.body.reservation.id}`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(422);
    expect(cancelTooLate.body.code).toBe('CANCELLATION_WINDOW_EXPIRED');

    // 5. Cancellation >= 4 hours before scheduledAt must succeed (200 CANCELLED), release the slot, and lock immutability
    const validCancelSchedule = futureSlotIso(6, 15, 0);
    const validCancelCreate = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        slotId,
        scheduledAt: validCancelSchedule,
        passenger: {
          name: 'Valid Cancel Passenger',
          email: 'valid-cancel@e2e.aero',
          document: 'DOC-VALID-CANCEL',
          category: 'VIP',
        },
      })
      .expect(201);

    const validCancelId = validCancelCreate.body.reservation.id as string;

    await request(app.getHttpServer())
      .patch(`/reservations/${validCancelId}/confirm`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(200);

    const cancelledOk = await request(app.getHttpServer())
      .delete(`/reservations/${validCancelId}`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(200);
    expect(cancelledOk.body.reservation.status).toBe('CANCELLED');

    // Cancelled reservation is now immutable
    const confirmAfterCancel = await request(app.getHttpServer())
      .patch(`/reservations/${validCancelId}/confirm`)
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(422);
    expect(confirmAfterCancel.body.code).toBe('IMMUTABLE_RESERVATION');
  });
});
