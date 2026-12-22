import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../infra/auth/current-user.decorator';

@ApiTags('Auth')
@ApiBearerAuth()
@Controller('auth')
export class MeController {
  @Get('me')
  @ApiOperation({ summary: 'Return authenticated user claims from JWT' })
  @ApiOkResponse({ description: 'Current authenticated user' })
  handle(@CurrentUser() user: AuthenticatedUser) {
    return {
      user: {
        id: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
