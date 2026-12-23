'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import ConfirmDialog from '@/components/ui/forms/ConfirmDialog';
import GenericTable, { GenericTableColumn } from '@/components/ui/tables/GenericTable';
import { useCurrentUser } from '@/hooks/auth/useCurrentUser';
import { useCoordinatorInvites, useRevokeCoordinatorInvite } from '@/hooks/coordinator-invites/useCoordinatorInvites';
import { ROLE_NAMES } from '@/lib/constants/role-names';
import { errorMessage } from '@/lib/api-error';
import type { CoordinatorInvite, InviteStatus } from '@/types/coordinator-invites/coordinator-invite';

const INVITE_ROLES: string[] = [ROLE_NAMES.ADMIN, ROLE_NAMES.SECRETARIA];

const STATUS: Record<InviteStatus, string> = {
  PENDING: 'Aguardando',
  USED: 'Usado',
  EXPIRED: 'Vencido',
  REVOKED: 'Cancelado',
};

const columns: GenericTableColumn<CoordinatorInvite>[] = [
  { key: 'pastoral', label: 'Pastoral', render: (i) => i.pastoralGroup.name },
  { key: 'who', label: 'Pessoa', render: (i) => i.acceptedUser?.name ?? i.email ?? 'Qualquer e-mail' },
  {
    key: 'expires',
    label: 'Vale até',
    render: (i) => new Date(i.expiresAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }),
  },
  { key: 'status', label: 'Situação', render: (i) => STATUS[i.status] },
];

export default function ConvitesPage() {
  const router = useRouter();
  const { data: me, isLoading: userLoading } = useCurrentUser();
  const allowed = !!me?.role && INVITE_ROLES.includes(me.role.name);
  const { data: invites = [], isLoading, error } = useCoordinatorInvites({ enabled: allowed });
  const revoke = useRevokeCoordinatorInvite();
  const [selected, setSelected] = useState<CoordinatorInvite | null>(null);

  if (userLoading) return <p className="mt-8 text-base text-gray-700">Carregando...</p>;
  if (!me) return <p className="mt-8 text-base text-red-600">Sua sessão acabou. Entre de novo.</p>;
  if (!allowed) return <p role="alert" className="mt-8 text-base text-red-600">Você não tem acesso a esta página.</p>;

  function close() {
    revoke.reset();
    setSelected(null);
  }

  return (
    <>
      <Header
        title="Convites"
        description="Convites para coordenadores de pastoral."
        onBack={() => router.push('/pessoas')}
        actions={[{ label: 'Convidar coordenador', onClick: () => router.push('/pessoas/convites/registrar') }]}
      />

      {!!error && (
        <p role="alert" className="mt-4 text-base text-red-600">
          {errorMessage(error, 'Não foi possível carregar os convites.')}
        </p>
      )}

      <div className="my-6">
        <GenericTable
          columns={columns}
          items={invites}
          rowKey={(i) => i.id}
          isLoading={isLoading}
          emptyMessage="Ainda não há convites."
          actions={[
            {
              label: 'Cancelar convite',
              variant: 'danger',
              disabled: (i) => i.status !== 'PENDING',
              onClick: setSelected,
            },
          ]}
        />
      </div>

      {selected && (
        <ConfirmDialog
          title="Cancelar convite?"
          message={`O link da pastoral ${selected.pastoralGroup.name} vai parar de funcionar.`}
          confirmLabel="Cancelar convite"
          cancelLabel="Voltar"
          danger
          isLoading={revoke.isPending}
          error={revoke.error ? errorMessage(revoke.error, 'Não foi possível cancelar.') : null}
          onConfirm={() => revoke.mutate(selected.id, { onSuccess: close })}
          onCancel={close}
        />
      )}
    </>
  );
}
