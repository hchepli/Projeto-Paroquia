import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';

// Lido no BUILD (o standalone serializa esta config). Trocar de storage = rebuild.
const imageHosts = (process.env.IMAGE_HOSTS ?? 'res.cloudinary.com')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

// Report-only: só registra violações, não bloqueia nada. Em dev fica desligada.
// 'unsafe-inline' porque o Next injeta scripts/estilos inline; nonce fica para o pós-lançamento.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'report-uri /api/csp-report',
].join('; ');

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  images: {
    remotePatterns: [
      ...imageHosts.map((hostname) => ({ protocol: 'https' as const, hostname })),
      ...(isDev ? [{ protocol: 'https' as const, hostname: 'placeholder.local' }] : []),
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
          },
          ...(isDev ? [] : [{ key: 'Content-Security-Policy-Report-Only', value: csp }]),
        ],
      },
      // Telas abertas por link com token: não mandam Referer para lugar nenhum.
      // Fica depois da regra geral para sobrescrever o mesmo header.
      ...['/esqueci-senha', '/redefinir-senha', '/convite'].map((source) => ({
        source,
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      })),
    ];
  },
};

export default nextConfig;
