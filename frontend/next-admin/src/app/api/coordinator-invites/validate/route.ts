import { NextRequest } from 'next/server';
import { publicProxy } from '@/lib/api-proxy';

export async function POST(req: NextRequest) {
  return publicProxy(req, '/coordinator-invites/validate');
}
