import { Module } from '@nestjs/common';
import { AuthModule } from './infra/auth/auth.module';
import { DatabaseModule } from './infra/database/prisma/database.module';
import { AuthHttpModule } from './modules/auth/auth-http.module';
import { ReservationsModule } from './modules/reservations/reservations.module';

@Module({
  imports: [DatabaseModule, AuthModule, AuthHttpModule, ReservationsModule],
})
export class AppModule {}
