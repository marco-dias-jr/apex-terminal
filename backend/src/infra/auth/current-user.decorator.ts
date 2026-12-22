import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../../modules/reservations/domain/reservation/enterprise/entities/reservation';

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
  email: string;
  name: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user: AuthenticatedUser }>();
    return request.user;
  },
);
