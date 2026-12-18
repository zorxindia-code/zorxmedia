import { NextResponse, type NextRequest } from "next/server";

/**
 * A fast first check for the Content Studio: no session cookie, no studio page.
 * It only looks for the cookie; every page and every action still verifies the
 * session against the database before doing anything.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const open = pathname === "/admin/login";
  if (!open && !req.cookies.has("zx_studio")) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return withPrivateHeaders(NextResponse.redirect(url));
  }
  return withPrivateHeaders(NextResponse.next());
}

function withPrivateHeaders(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("X-Frame-Options", "DENY");
  return res;
}

export const config = { matcher: ["/admin", "/admin/:path*", "/preview/:path*"] };
