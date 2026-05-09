import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const token = cookies().get('access_token')?.value;
  
  // Extract FormData directly from the incoming NextRequest
  const formData = await req.formData();
  
  const res = await fetch(`${API_URL}/admin/products/${params.id}/image`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData, // Passing FormData automatically sets the correct multipart headers
  });
  
  // Backend might return 413 Payload Too Large
  if (!res.ok) {
     return NextResponse.json({ detail: res.statusText }, { status: res.status });
  }

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}