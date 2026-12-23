'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import { useCurrentUser } from '@/hooks/auth/useCurrentUser';
import { useCreateCoordinatorInvite } from '@/hooks/coordinator-invites/useCoordinatorInvites';
import { usePastoralGroups } from '@/hooks/pastoral-groups/usePastoralGroups';
import { ROLE_NAMES } from '@/lib/constants/role-names';
import { errorMessage } from '@/lib/api-error';
import type { CreatedCoordinatorInvite } from '@/types/coordinator-invites/coordinator-invite';

const INVITE_ROLES: string[] = [ROLE_NAMES.ADMIN, ROLE_NAMES.SECRETARIA];
const field = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-base';
const primary = 'rounded-lg bg-[#701513] px-5 py-3 text-base font-medium text-white hover:bg-[#5a100f] disabled:opacity-60';
const secondary = 'rounded-lg border border-gray-300 px-5 py-3 text-base';

export default function RegistrarConvitePage() {
  const router = useRouter();
  const { data: me, isLoading } = useCurrentUser();
  const allowed = !!me?.role && INVITE_ROLES.includes(me.role.name);
  const { data: pastorais = [], error: pastoraisError } = usePastoralGroups({ enabled: allowed });
  const create = useCreateCoordinatorInvite();

  const [pastoralId, setPastoralId] = useState('');
  const [days, setDays] = useState('3');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState('');

  if (isLoading) return <p className="mt-8 text-base text-gray-700">Carregando...</p>;
  if (!me) return <p className="mt-8 text-base text-red-600">Sua sessão acabou. Entre de novo.</p>;
  if (!allowed) return <p role="alert" className="mt-8 text-base text-red-600">Você não tem acesso a esta página.</p>;

  function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!pastoralId) return setFormError('Escolha a pastoral.');
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setFormError('Escreva um e-mail válido ou deixe em branco.');
    }
    setFormError('');
    create.mutate({
      pastoralGroupId: Number(pastoralId),
      validDays: Number(days),
      email: email.trim() || undefined,
    });
  }

  function again() {
    create.reset();
    setPastoralId('');
    setEmail('');
    setDays('3');
  }

  const shownError =
    formError || (create.error ? errorMessage(create.error, 'Não foi possível gerar o convite.') : '');

  return (
    <>
      <Header
        title="Convidar coordenador"
        description="Gere um link para a pessoa fazer o próprio cadastro."
        onBack={() => router.push('/pessoas')}
      />

      {create.data ? (
        <InviteLink invite={create.data} onAgain={again} onList={() => router.push('/pessoas/convites')} />
      ) : (
        <form onSubmit={submit} noValidate className="mt-6 max-w-xl space-y-5">
          <label className="block text-base font-medium">
            Pastoral
            <select className={field} value={pastoralId} onChange={(e) => setPastoralId(e.target.value)}>
              <option value="">Escolha...</option>
              {pastorais.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>

          <label className="block text-base font-medium">
            Por quantos dias o link vale
            <select className={field} value={days} onChange={(e) => setDays(e.target.value)}>
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>{d === 1 ? '1 dia' : `${d} dias`}</option>
              ))}
            </select>
          </label>

          <label className="block text-base font-medium">
            E-mail da pessoa (se quiser)
            <span className="block text-sm font-normal text-gray-600">
              Se preencher, só este e-mail consegue se cadastrar.
            </span>
            <input type="email" className={field} value={email} maxLength={180}
              onChange={(e) => setEmail(e.target.value)} />
          </label>

          {!!pastoraisError && (
            <p role="alert" className="text-base text-red-600">
              Não foi possível carregar as pastorais. Tente de novo em instantes.
            </p>
          )}
          {shownError && <p role="alert" className="text-base text-red-600">{shownError}</p>}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={create.isPending} className={primary}>
              {create.isPending ? 'Gerando...' : 'Gerar link'}
            </button>
            <button type="button" onClick={() => router.push('/pessoas')} className={secondary}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </>
  );
}

function InviteLink({ invite, onAgain, onList }: {
  invite: CreatedCoordinatorInvite;
  onAgain: () => void;
  onList: () => void;
}) {
  const [copyMessage, setCopyMessage] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(invite.link);
      setCopyMessage('Link copiado. Agora cole na conversa do WhatsApp.');
    } catch {
      setCopyMessage('Não deu para copiar sozinho. Toque no link, selecione tudo e copie.');
    }
  }

  return (
    <div className="mt-6 max-w-xl space-y-4">
      <p className="text-base">
        Convite para a pastoral <strong>{invite.pastoralGroup.name}</strong>, válido até{' '}
        {new Date(invite.expiresAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.
      </p>
      <p className="rounded-lg bg-yellow-50 px-3 py-2 text-base text-yellow-900">
        Copie agora: o link não aparece de novo. Envie só para a pessoa convidada.
      </p>
      <input readOnly aria-label="Link do convite" value={invite.link} className={field}
        onFocus={(e) => e.target.select()} />
      {copyMessage && <p role="status" className="text-base text-gray-700">{copyMessage}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={copy} className={primary}>Copiar link</button>
        <button type="button" onClick={onList} className={secondary}>Ver convites</button>
        <button type="button" onClick={onAgain} className={secondary}>Fazer outro convite</button>
      </div>
    </div>
  );
}
