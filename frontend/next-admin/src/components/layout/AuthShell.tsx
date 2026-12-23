// Moldura das telas sem login (mesmo visual do login).
import Image from 'next/image';
import Link from 'next/link';
import { BRAND } from '@/config/brand';

export const authField =
  'mt-1.5 w-full rounded-lg border border-white/20 bg-white/10 px-3.5 py-3 text-base text-white outline-none transition focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/25';
export const authButton =
  'w-full rounded-lg bg-[#701513] py-3 text-base font-medium text-white transition hover:bg-[#8a1a17] disabled:opacity-60';
export const authError = 'text-base text-[#ff8783]';

export function AuthLoginLink({ label = 'Voltar para a entrada' }: { label?: string }) {
  return (
    <p className="mt-6 text-center">
      <Link href="/login" className="text-base text-white/80 underline underline-offset-4 hover:text-white">
        {label}
      </Link>
    </p>
  );
}

export default function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#1C1512] px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-white/15 bg-white/10 px-6 py-8 shadow-2xl sm:px-8">
        <div className="flex flex-col items-center text-center">
          <Image src={BRAND.logo} alt={BRAND.logoAlt} className="h-20 w-auto" priority />
          <h1 className="mt-4 text-2xl font-semibold text-white">{title}</h1>
        </div>
        <div className="mt-6 text-base text-white/80">{children}</div>
      </div>
    </main>
  );
}
