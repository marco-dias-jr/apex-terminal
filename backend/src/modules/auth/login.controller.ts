import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import * as bcrypt from 'bcryptjs';
import { Public } from '../../infra/auth/public.decorator';
import { PrismaService } from '../../infra/database/prisma/prisma.service';
import { ZodValidationPipe } from '../../infra/http/pipes/zod-validation.pipe';
import { UserRole } from '../reservations/domain/reservation/enterprise/entities/reservation';
import { LoginBody, loginBodySchema, LoginSwaggerDto } from './dtos/login.dto';

@ApiTags('Auth')
@Controller('auth')
export class LoginController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user and issue JWT access token' })
  @ApiBody({ type: LoginSwaggerDto })
  @ApiOkResponse({
    description: 'Authenticated successfully',
    schema: {
      example: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        user: {
          id: '22222222-2222-4222-8222-222222222222',
          name: 'Rafael Nogueira',
          email: 'agent@apexterminal.com',
          role: 'AGENT',
        },
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  async handle(
    @Body(new ZodValidationPipe(loginBodySchema)) body: LoginBody,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { email: body.email.trim().toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    const passwordMatches = await bcrypt.compare(
      body.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    const role = user.role as UserRole;
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      userId: user.id,
      role,
      email: user.email,
      name: user.name,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role,
      },
    };
  }
}
