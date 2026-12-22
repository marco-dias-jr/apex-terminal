import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../modules/reservations/domain/reservation/enterprise/entities/reservation';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
