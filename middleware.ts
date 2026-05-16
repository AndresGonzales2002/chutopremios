import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const adminCookie = request.cookies.get("chutopremios_admin_session")?.value;
  const tokenSeguro = process.env.ADMIN_SESSION_TOKEN;

  if (!adminCookie || adminCookie !== tokenSeguro) {
    const loginUrl = new URL("/admin-login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};