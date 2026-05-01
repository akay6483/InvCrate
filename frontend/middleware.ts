import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// Fallback to empty string to prevent build errors if env is missing, 
// but jwtVerify will fail securely if the secret is wrong.
const secret = new TextEncoder().encode(process.env.JWT_SECRET_KEY || "");

async function verifyAccessToken(token: string) {
  // jwtVerify automatically checks the signature and the "exp" (expiration) claim
  const { payload } = await jwtVerify(token, secret);
  return payload as { sub: string; role: string; exp: number };
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("access_token")?.value;

  // --- ADMIN ROUTE PROTECTION ---
  if (pathname.startsWith("/admin")) {
    if (!token) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    try {
      const payload = await verifyAccessToken(token);
      if (payload.role !== "admin") {
        // Valid token, but not an admin. Kick them to the catalog.
        return NextResponse.redirect(new URL("/", req.url));
      }
      return NextResponse.next();
    } catch (err) {
      // Token is forged, expired, or tampered with
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  // --- CUSTOMER ROUTE PROTECTION ---
  if (pathname.startsWith("/account")) {
    if (!token) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    try {
      await verifyAccessToken(token);
      return NextResponse.next();
    } catch (err) {
      console.error("Middleware JWT Error:", err); // <-- Added this line
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};