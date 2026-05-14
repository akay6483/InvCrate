import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function PATCH(request: Request) {
  const token = cookies().get("access_token")?.value;
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";
  const body = await request.json();

  const res = await fetch(`${backendUrl}/api/v1/admin/shop-settings`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}