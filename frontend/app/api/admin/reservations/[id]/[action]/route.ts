import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';
const ALLOWED_ACTIONS = new Set(['approve', 'reject', 'complete', 'cancel']);

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string; action: string } },
) {
  if (!ALLOWED_ACTIONS.has(params.action)) {
    return NextResponse.json({ detail: 'Unsupported reservation action' }, { status: 404 });
  }

  const token = cookies().get('access_token')?.value;
  const res = await fetch(`${API_URL}/admin/reservations/${params.id}/${params.action}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
