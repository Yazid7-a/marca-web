import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASS = process.env.ADMIN_PASS || "admin";

export function middleware(req: NextRequest) {
  const { pathname } = new URL(req.url);

  if (pathname.startsWith("/admin")) {
    const auth = req.headers.get("authorization");
    if (!auth?.startsWith("Basic ")) {
      return new NextResponse("Auth required", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="Secure Area"' },
      });
    }

    // Edge runtime: usar atob (no Buffer)
    const base64 = auth.split(" ")[1] ?? "";
    let user = "",
      pass = "";
    try {
      [user, pass] = atob(base64).split(":");
    } catch {
      return new NextResponse("Invalid auth header", { status: 400 });
    }

    if (user !== ADMIN_USER || pass !== ADMIN_PASS) {
      return new NextResponse("Forbidden", { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
