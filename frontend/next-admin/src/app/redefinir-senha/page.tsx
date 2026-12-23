'use client';

import { useState } from 'react';
import Link from 'next/link';
import AuthShell, { AuthLoginLink, authButton, authError, authField } from '@/components/layout/AuthShell';
import { clearHashToken, useHashToken } from '@/hooks/auth/useHashToken';
import { publicPost } from '@/lib/public-post';
import { PASSWORD_RULES, passwordProblem } from '@/lib/users/password';

export default function RedefinirSenhaPage() {
  const token = useHashToken();
  const [done, setDone] = useState(false);

  return (
    <AuthShell title="Criar uma nova senha">
      {done ? (
        <p role="status">Senha alterada. Entre com a nova senha.</p>
      ) : token === null ? (
        <p>Carregando...</p>
      ) : (
        // key: se outro link for aberto na mesma aba, o formulário começa do zero.
        <ResetForm key={token} token={token} onDone={() => { setDone(true); clearHashToken(); }} />
      )}
      <AuthLoginLink label={done ? 'Entrar' : undefined} />
    </AuthShell>
  );
}

function ResetForm({ token, onDone }: { token: string; onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [deadLink, setDeadLink] = useState(!token);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (password !== confirm) return setError('As duas senhas estão diferentes. Escreva de novo.');

    setError('');
    setLoading(true);
    const result = await publicPost('/api/auth/reset-password', { token, newPassword: password });
    setLoading(false);

    if (result.ok) return onDone();
    // 400 que não fala da senha = link vencido, usado ou incompleto.
    if (result.status === 400 && !result.message.startsWith('A senha')) return setDeadLink(true);
    setError(result.message);
  }

  if (deadLink) {
    return (
      <div role="alert" className="space-y-3">
        <p>Este link não vale mais. Ele dura 30 minutos e só funciona uma vez.</p>
        <p>
          <Link href="/esqueci-senha" className="text-white underline underline-offset-4">
            Pedir um novo link
          </Link>
        </p>
      </div>
    );
  }

  const type = show ? 'text' : 'password';
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p>{PASSWORD_RULES} Este link vale por 30 minutos.</p>
      <label className="block">
        Nova senha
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
        {loading ? 'Salvando...' : 'Salvar nova senha'}
      </button>
    </form>
  );
}
