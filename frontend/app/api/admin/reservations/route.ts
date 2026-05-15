import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export async function GET(req: NextRequest) {
  const token = cookies().get('access_token')?.value;
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  const url = new URL(`${API_URL}/admin/reservations`);
  if (status) url.searchParams.append('status', status);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
