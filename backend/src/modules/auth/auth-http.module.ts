import { Module } from '@nestjs/common';
import { LoginController } from './login.controller';
import { MeController } from './me.controller';

@Module({
  controllers: [LoginController, MeController],
})
export class AuthHttpModule {}
