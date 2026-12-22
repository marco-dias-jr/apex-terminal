import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from './current-user.decorator';
import { RolesGuard } from './roles.guard';

function makeExecutionContext(
  user?: AuthenticatedUser,
): ExecutionContext {
  return {
    getHandler: () => (() => undefined),
    getClass: () => class DummyController {},
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('should allow access when endpoint has no @Roles metadata', () => {
    const reflector = {
      getAllAndOverride: () => undefined,
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    const allowed = guard.canActivate(
      makeExecutionContext({
        userId: 'u-1',
        role: 'VIEWER',
        email: 'viewer@apexterminal.com',
        name: 'Viewer',
      }),
    );

    expect(allowed).toBe(true);
  });

  it('should allow AGENT and ADMIN and reject VIEWER with ForbiddenException when @Roles requires ADMIN or AGENT', () => {
    const reflector = {
      getAllAndOverride: () => ['ADMIN', 'AGENT'],
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(
      guard.canActivate(
        makeExecutionContext({
          userId: 'u-2',
          role: 'AGENT',
          email: 'agent@apexterminal.com',
          name: 'Agent',
        }),
      ),
    ).toBe(true);

    expect(() =>
      guard.canActivate(
        makeExecutionContext({
          userId: 'u-3',
          role: 'VIEWER',
          email: 'viewer@apexterminal.com',
          name: 'Viewer',
        }),
      ),
    ).toThrow(ForbiddenException);
  });
});
