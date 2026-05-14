import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  const token = cookies().get("access_token")?.value;
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";
  const formData = await request.formData(); // Pass FormData directly for the file

  const res = await fetch(`${backendUrl}/api/v1/admin/shop-settings/logo`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }, // Do NOT set Content-Type, fetch handles the multipart boundary automatically
    body: formData,
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}