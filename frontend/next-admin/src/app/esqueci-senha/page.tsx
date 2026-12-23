'use client';

import { useState } from 'react';
import AuthShell, { AuthLoginLink, authButton, authError, authField } from '@/components/layout/AuthShell';
import { publicPost } from '@/lib/public-post';

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Escreva um e-mail válido.');
    setError('');
    setLoading(true);
    const result = await publicPost('/api/auth/forgot-password', { email: email.trim() });
    setLoading(false);
    if (result.ok) setSent(result.message);
    else setError(result.message);
  }

  return (
    <AuthShell title="Esqueci minha senha">
      {sent ? (
        <div role="status" className="space-y-3">
          <p>{sent}</p>
          <p>Se não chegar em alguns minutos, olhe a caixa de spam ou fale com a secretaria.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <p>Escreva o e-mail que você usa para entrar. Enviaremos um link que vale por 30 minutos.</p>
          <label className="block">
            E-mail
            <input type="email" autoComplete="username" value={email} maxLength={180}
              onChange={(e) => setEmail(e.target.value)} className={authField} />
          </label>
          {error && <p role="alert" className={authError}>{error}</p>}
          <button type="submit" disabled={loading} className={authButton}>
            {loading ? 'Enviando...' : 'Enviar link'}
          </button>
        </form>
      )}
      <AuthLoginLink />
    </AuthShell>
  );
}
