import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// Formato definido pela JwtStrategy.validate()
export interface AuthUser {
  userId: string;
  email: string;
  roleId: number;
  roleName: string;
  pastoralGroupId: number | null;
}

/** Request depois do JwtAuthGuard. Reaproveitado por guards e interceptors. */
export type AuthenticatedRequest = { user?: AuthUser };

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined =>
    ctx.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
