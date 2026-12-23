import { NextRequest } from 'next/server';
import { invalidId, proxyRequest } from '@/lib/api-proxy';

type Ctx = { params: Promise<{ id: string }> };

// Exclusão definitiva (LGPD).
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  return invalidId(id) ?? proxyRequest(req, `/newsletter-subscribers/${id}`);
}