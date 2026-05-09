import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export async function GET(req: NextRequest) {
  const token = cookies().get('access_token')?.value;
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('product_id');
  
  const url = new URL(`${API_URL}/admin/stock-movements`);
  if (productId) url.searchParams.append('product_id', productId);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store'
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function POST(req: NextRequest) {
  const token = cookies().get('access_token')?.value;
  const body = await req.json();
  
  const res = await fetch(`${API_URL}/admin/stock-movements`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}