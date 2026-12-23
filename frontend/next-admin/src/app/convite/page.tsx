'use client';

import { useCallback, useEffect, useState } from 'react';
import AuthShell, { AuthLoginLink, authButton, authError, authField } from '@/components/layout/AuthShell';
import { clearHashToken, useHashToken } from '@/hooks/auth/useHashToken';
import { publicPost } from '@/lib/public-post';
import { PASSWORD_RULES, passwordProblem } from '@/lib/users/password';

type Invite =
  | { state: 'loading' }
  | { state: 'ready'; pastoral: string }
  | { state: 'dead' }
  | { state: 'failed'; message: string };

async function checkInvite(token: string): Promise<Invite> {
  const result = await publicPost<{ pastoralGroupName: string }>('/api/coordinator-invites/validate', { token });
  if (result.ok && result.data) return { state: 'ready', pastoral: result.data.pastoralGroupName };
  if (result.status === 400) return { state: 'dead' };
  return { state: 'failed', message: result.message };
}

const DEAD = 'Este convite não vale mais. Peça um novo convite à secretaria.';

export default function ConvitePage() {
  const token = useHashToken();
  const [done, setDone] = useState(false);

  return (
    <AuthShell title="Cadastro de coordenador">
      {done ? (
        <p role="status">Cadastro concluído. Entre com seu e-mail e senha.</p>
      ) : token === null ? (
        <p>Carregando...</p>
      ) : !token ? (
        <p role="alert">{DEAD}</p>
      ) : (
        <InviteForm key={token} token={token} onDone={() => { setDone(true); clearHashToken(); }} />
      )}
      <AuthLoginLink label={done ? 'Entrar' : undefined} />
    </AuthShell>
  );
}

function InviteForm({ token, onDone }: { token: string; onDone: () => void }) {
  const [invite, setInvite] = useState<Invite>({ state: 'loading' });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => checkInvite(token).then(setInvite), [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('Escreva seu nome.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Escreva um e-mail válido.');
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (password !== confirm) return setError('As duas senhas estão diferentes. Escreva de novo.');

    setError('');
    setLoading(true);
    const result = await publicPost('/api/coordinator-invites/accept', {
      token,
      name: name.trim(),
      email: email.trim(),
      password,
    });
    if (result.ok) return onDone();

    // Um 400 pode ser "outro e-mail" ou convite que venceu agora: confere qual.
    if (result.status === 400) {
      const current = await checkInvite(token);
      if (current.state === 'dead') setInvite(current);
    }
    setError(result.message);
    setLoading(false);
  }

  if (invite.state === 'loading') return <p>Conferindo o convite...</p>;
  if (invite.state === 'dead') return <p role="alert">{DEAD}</p>;
  if (invite.state === 'failed') {
    return (
      <div className="space-y-4">
        <p role="alert">{invite.message}</p>
        <button type="button" className={authButton}
          onClick={() => { setInvite({ state: 'loading' }); void load(); }}>
          Tentar de novo
        </button>
      </div>
    );
  }

  const type = show ? 'text' : 'password';
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p>
        Você foi convidado para coordenar a pastoral <strong className="text-white">{invite.pastoral}</strong>.
      </p>
      <label className="block">
        Seu nome
        <input autoComplete="name" value={name} maxLength={150}
          onChange={(e) => setName(e.target.value)} className={authField} />
      </label>
      <label className="block">
        Seu e-mail
        <input type="email" autoComplete="username" value={email} maxLength={180}
          onChange={(e) => setEmail(e.target.value)} className={authField} />
      </label>
      <label className="block">
        Crie uma senha
        <span className="block text-sm text-white/70">{PASSWORD_RULES}</span>
        <input type={type} autoComplete="new-password" value={password} maxLength={72}
          onChange={(e) => setPassword(e.target.value)} className={authField} />
      </label>
      <label className="block">
        Escreva a senha de novo
        <input type={type} autoComplete="new-password" value={confirm} maxLength={72}
          onChange={(e) => setConfirm(e.target.value)} className={authField} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" className="h-5 w-5" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Mostrar senha
      </label>
      {error && <p role="alert" className={authError}>{error}</p>}
      <button type="submit" disabled={loading} className={authButton}>
        {loading ? 'Cadastrando...' : 'Concluir cadastro'}
      </button>
    </form>
  );
}
