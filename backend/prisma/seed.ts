import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function futureUtcSlot(daysAhead: number, hour: number, minute: 0 | 30 = 0): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hour, minute, 0, 0);
  return date;
}

async function main() {
  console.log('Seeding Apex Terminal database...');

  const [adminHash, agentHash, viewerHash] = await Promise.all([
    bcrypt.hash('Apex@Admin2026', 10),
    bcrypt.hash('Apex@Agent2026', 10),
    bcrypt.hash('Apex@Viewer2026', 10),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@apexterminal.com' },
    update: {},
    create: {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Beatriz Almeida',
      email: 'admin@apexterminal.com',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  const agent = await prisma.user.upsert({
    where: { email: 'agent@apexterminal.com' },
    update: {},
    create: {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Rafael Nogueira',
      email: 'agent@apexterminal.com',
      passwordHash: agentHash,
      role: 'AGENT',
    },
  });

  await prisma.user.upsert({
    where: { email: 'viewer@apexterminal.com' },
    update: {},
    create: {
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Camila Duarte',
      email: 'viewer@apexterminal.com',
      passwordHash: viewerHash,
      role: 'VIEWER',
    },
  });

  const slotsData = [
    {
      id: 'aaaa1111-1111-4111-8111-111111111111',
      code: 'VIP-01',
      name: 'Sala VIP Sovereign',
      type: 'VIP_LOUNGE',
      capacity: 12,
    },
    {
      id: 'aaaa2222-2222-4222-8222-222222222222',
      code: 'VIP-02',
      name: 'Sala VIP Horizon',
      type: 'VIP_LOUNGE',
      capacity: 8,
    },
    {
      id: 'aaaa3333-3333-4333-8333-333333333333',
      code: 'GATE-01',
      name: 'Gate Executivo Alpha',
      type: 'GATE',
      capacity: 1,
    },
    {
      id: 'aaaa4444-4444-4444-8444-444444444444',
      code: 'HGR-01',
      name: 'Hangar 1 — Heavy Jets',
      type: 'HANGAR',
      capacity: 2,
    },
    {
      id: 'aaaa5555-5555-4555-8555-555555555555',
      code: 'GND-01',
      name: 'Handling & Jet-A1 Fueling Bay',
      type: 'GROUND_SERVICE',
      capacity: 1,
    },
  ];

  for (const slot of slotsData) {
    await prisma.slot.upsert({
      where: { code: slot.code },
      update: {},
      create: slot,
    });
  }

  const passengersData = [
    {
      id: 'bbbb1111-1111-4111-8111-111111111111',
      name: 'Henrique Vasconcelos',
      email: 'henrique@vasconcelos.capital',
      document: 'PASS-BR-904122',
      category: 'VIP',
    },
    {
      id: 'bbbb2222-2222-4222-8222-222222222222',
      name: 'Sophia Laurent',
      email: 's.laurent@geneva-holdings.ch',
      document: 'PASS-CH-441890',
      category: 'VIP',
    },
    {
      id: 'bbbb3333-3333-4333-8333-333333333333',
      name: 'Cmdt. Eduardo Ferraz',
      email: 'e.ferraz@execjets.aero',
      document: 'ANAC-77821',
      category: 'CREW',
    },
    {
      id: 'bbbb4444-4444-4444-8444-444444444444',
      name: 'AeroCatering Prime Ops',
      email: 'dispatch@aerocatering.com',
      document: 'CNPJ-421009880001',
      category: 'SERVICE_PROVIDER',
    },
  ];

  for (const passenger of passengersData) {
    await prisma.passenger.upsert({
      where: { document: passenger.document },
      update: {},
      create: passenger,
    });
  }

  const existingReservations = await prisma.reservation.count();
  if (existingReservations === 0) {
    const now = new Date();

    const seedReservations = [
      {
        id: 'cccc0001-1111-4111-8111-111111111111',
        slotId: slotsData[0].id,
        passengerId: passengersData[0].id,
        createdById: agent.id,
        scheduledAt: futureUtcSlot(1, 10, 0),
        status: 'CONFIRMED',
        notes: 'Gulfstream G650ER — Transfer blindado solicitado.',
        confirmedAt: now,
      },
      {
        id: 'cccc0002-1111-4111-8111-111111111111',
        slotId: slotsData[1].id,
        passengerId: passengersData[1].id,
        createdById: admin.id,
        scheduledAt: futureUtcSlot(1, 11, 30),
        status: 'PENDING',
        notes: 'Voo privado Genebra -> Guarulhos.',
      },
      {
        id: 'cccc0003-1111-4111-8111-111111111111',
        slotId: slotsData[2].id,
        passengerId: passengersData[2].id,
        createdById: agent.id,
        scheduledAt: futureUtcSlot(1, 14, 0),
        status: 'CHECKED_IN',
        notes: 'Tripulação Global 7500 em briefing.',
        confirmedAt: now,
        checkedInAt: now,
      },
      {
        id: 'cccc0004-1111-4111-8111-111111111111',
        slotId: slotsData[3].id,
        passengerId: passengersData[2].id,
        createdById: admin.id,
        scheduledAt: futureUtcSlot(1, 16, 0),
        status: 'PENDING',
        notes: 'Pernoite de aeronave prefixo PR-APX.',
      },
      {
        id: 'cccc0005-1111-4111-8111-111111111111',
        slotId: slotsData[4].id,
        passengerId: passengersData[3].id,
        createdById: agent.id,
        scheduledAt: futureUtcSlot(2, 9, 0),
        status: 'CONFIRMED',
        notes: 'Abastecimento completo Jet-A1 + catering quente.',
        confirmedAt: now,
      },
      {
        id: 'cccc0006-1111-4111-8111-111111111111',
        slotId: slotsData[0].id,
        passengerId: passengersData[1].id,
        createdById: agent.id,
        scheduledAt: futureUtcSlot(2, 13, 30),
        status: 'PENDING',
        notes: 'Recepção diplomática com 4 acompanhantes.',
      },
      {
        id: 'cccc0007-1111-4111-8111-111111111111',
        slotId: slotsData[1].id,
        passengerId: passengersData[0].id,
        createdById: admin.id,
        scheduledAt: futureUtcSlot(2, 17, 0),
        status: 'CONFIRMED',
        notes: 'Reunião executiva pré-embarque.',
        confirmedAt: now,
      },
      {
        id: 'cccc0008-1111-4111-8111-111111111111',
        slotId: slotsData[2].id,
        passengerId: passengersData[0].id,
        createdById: agent.id,
        scheduledAt: futureUtcSlot(3, 10, 30),
        status: 'CANCELLED',
        notes: 'Voo remarcado pelo operador.',
        cancelledAt: now,
      },
      {
        id: 'cccc0009-1111-4111-8111-111111111111',
        slotId: slotsData[3].id,
        passengerId: passengersData[2].id,
        createdById: admin.id,
        scheduledAt: futureUtcSlot(3, 15, 0),
        status: 'COMPLETED',
        notes: 'Inspeção pré-voo concluída sem pendências.',
        confirmedAt: now,
        checkedInAt: now,
        completedAt: now,
      },
      {
        id: 'cccc0010-1111-4111-8111-111111111111',
        slotId: slotsData[4].id,
        passengerId: passengersData[3].id,
        createdById: agent.id,
        scheduledAt: futureUtcSlot(4, 11, 0),
        status: 'PENDING',
        notes: 'GPU + serviço de rampa prioritário.',
      },
      {
        id: 'cccc0011-1111-4111-8111-111111111111',
        slotId: slotsData[0].id,
        passengerId: passengersData[1].id,
        createdById: admin.id,
        scheduledAt: futureUtcSlot(4, 16, 30),
        status: 'CONFIRMED',
        notes: 'Desembarque internacional com despacho aduaneiro.',
        confirmedAt: now,
      },
      {
        id: 'cccc0012-1111-4111-8111-111111111111',
        slotId: slotsData[1].id,
        passengerId: passengersData[0].id,
        createdById: agent.id,
        scheduledAt: futureUtcSlot(5, 12, 0),
        status: 'PENDING',
        notes: 'Conexão helicóptero Faria Lima.',
      },
    ];

    await prisma.reservation.createMany({ data: seedReservations });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
