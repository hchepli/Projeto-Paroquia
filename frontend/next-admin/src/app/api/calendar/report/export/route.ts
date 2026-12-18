import { NextRequest, NextResponse } from 'next/server';
import { apiFetch } from '@/lib/api';
import { backendUnavailable, getToken, sessionExpired } from '@/lib/api-proxy';
import { logBackendFailure } from '@/lib/backend-log';

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';
  if (!YMD.test(startDate) || !YMD.test(endDate)) {
    return NextResponse.json(
      { message: 'Informe o período (início e fim).' },
      { status: 400 },
    );
  }

  const token = await getToken();
  if (!token) return sessionExpired();

  const path = `/calendar/report/export?startDate=${startDate}&endDate=${endDate}`;
  let res: Response;
  try {
    res = await apiFetch(path, { token, signal: AbortSignal.timeout(30_000) });
  } catch (error) {
    await logBackendFailure('GET', '/calendar/report/export', error);
    return backendUnavailable();
  }

  if (res.status === 401) return sessionExpired();

  if (!res.ok) {
    if (res.status >= 500) {
      return NextResponse.json(
        { code: 'BACKEND_ERROR', message: 'Não foi possível gerar a programação agora. Tente de novo.' },
        { status: res.status },
      );
    }
    const body = await res.json().catch(() => null);
    return NextResponse.json(body ?? { message: 'Erro ao gerar a programação.' }, { status: res.status });
  }

  return new NextResponse(await res.arrayBuffer(), {
    status: 200,
    headers: {
      'Content-Type': res.headers.get('content-type') ?? 'application/pdf',
      'Content-Disposition': res.headers.get('content-disposition') ?? 'attachment',
    },
  });
}