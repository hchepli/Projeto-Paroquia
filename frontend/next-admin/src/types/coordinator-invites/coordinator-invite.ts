export type InviteStatus = 'PENDING' | 'USED' | 'EXPIRED' | 'REVOKED';

export interface CoordinatorInvite {
  id: string;
  email: string | null;
  expiresAt: string;
  createdAt: string;
  status: InviteStatus;
  pastoralGroup: { id: number; name: string };
  createdBy: { id: string; name: string } | null;
  acceptedUser: { id: string; name: string; email: string } | null;
}

export interface CreateCoordinatorInvite {
  pastoralGroupId: number;
  email?: string;
  validDays: number;
}

export interface CreatedCoordinatorInvite {
  id: string;
  email: string | null;
  expiresAt: string;
  pastoralGroup: { id: number; name: string };
  /** Só vem na criação. Não guardar, não logar. */
  link: string;
}
