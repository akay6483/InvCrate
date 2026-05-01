import { NextRequest, NextResponse } from 'next/server'

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // Call FastAPI
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json();
      return NextResponse.json(err, { status: res.status });
    }

    const data = await res.json();
    const response = NextResponse.json({ ok: true });
    
    // Cookie settings
    const isProd = process.env.NODE_ENV === 'production';
    const cookieOpts = { httpOnly: true, secure: isProd, sameSite: 'strict' as const, path: '/' };

    // Set secure tokens
    response.cookies.set('access_token', data.access_token, { ...cookieOpts, maxAge: 1800 }); // 30 mins
    response.cookies.set('refresh_token', data.refresh_token, { ...cookieOpts, maxAge: 604800 }); // 7 days
    
    // Set JS-readable role for UI rendering
    response.cookies.set('user_role', data.role ?? 'customer', { sameSite: 'strict', path: '/', maxAge: 1800 });

    return response;
  } catch (error) {
    console.error("Login API Error:", error);
    return NextResponse.json({ detail: "Internal Server Error" }, { status: 500 });
  }
}