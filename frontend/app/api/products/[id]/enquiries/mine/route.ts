import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const token = cookies().get('access_token')?.value;
  const res = await fetch(`${API_URL}/products/${params.id}/enquiries/mine`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}