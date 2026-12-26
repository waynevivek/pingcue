import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth";
import { getSupabasePublicEnv } from "@/lib/supabase-env";

const PROTECTED_PREFIXES = ["/dashboard", "/invoices", "/settings"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/** Refreshes Supabase auth cookies and guards authenticated app routes. */
export async function proxy(request: NextRequest) {
  const env = getSupabasePublicEnv();
  const { pathname } = request.nextUrl;

  if (!env) {
    if (isProtectedPath(pathname)) {
      const loginUrl = request.nextUrl.clone();
      const targetPath = sanitizeRedirectPath(
        `${pathname}${request.nextUrl.search}`,
        "/dashboard"
      );
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      if (targetPath !== "/dashboard") {
        loginUrl.searchParams.set("mode", "signup");
        loginUrl.searchParams.set("next", targetPath);
      }
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    const targetPath = sanitizeRedirectPath(
      `${pathname}${request.nextUrl.search}`,
      "/dashboard"
    );
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    if (targetPath !== "/dashboard") {
      loginUrl.searchParams.set("mode", "signup");
      loginUrl.searchParams.set("next", targetPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (user && pathname === "/login") {
    const nextParam = request.nextUrl.searchParams.get("next");
    const safeNext = sanitizeRedirectPath(nextParam, "/dashboard");
    const destination =
      safeNext !== "/dashboard"
        ? new URL(safeNext, request.nextUrl.origin)
        : new URL(
            request.nextUrl.searchParams.get("upgrade") === "1"
              ? "/dashboard?upgrade=1"
              : "/dashboard",
            request.nextUrl.origin
          );
    return NextResponse.redirect(destination);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/invoices/:path*",
    "/settings/:path*",
    "/login",
    "/auth/reset-password",
    "/api/checkout",
  ],
};
