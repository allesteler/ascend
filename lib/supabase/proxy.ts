import { createServerClient } from "@supabase/ssr";

import {
  NextResponse,
  type NextRequest,
} from "next/server";

const protectedRoutes = [
  "/dashboard",
  "/accounts",
  "/transactions",
  "/analytics",
  "/budget",
  "/goals",
  "/investments",
  "/settings",
];

export async function updateSession(
  request: NextRequest,
) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env
      .NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet, headers) {
          /*
           * Update the cookies on the request so
           * Server Components see the refreshed
           * authentication state immediately.
           */
          cookiesToSet.forEach(
            ({ name, value }) => {
              request.cookies.set(
                name,
                value,
              );
            },
          );

          /*
           * Create a fresh response containing
           * the updated request cookies.
           */
          supabaseResponse =
            NextResponse.next({
              request,
            });

          /*
           * Send refreshed Supabase cookies
           * back to the browser.
           */
          cookiesToSet.forEach(
            ({
              name,
              value,
              options,
            }) => {
              supabaseResponse.cookies.set(
                name,
                value,
                options,
              );
            },
          );

          /*
           * Supabase SSR supplies cache headers
           * when authentication tokens refresh.
           *
           * Preserve them so authenticated
           * responses are not cached incorrectly.
           */
          Object.entries(headers).forEach(
            ([key, value]) => {
              supabaseResponse.headers.set(
                key,
                value,
              );
            },
          );
        },
      },
    },
  );

  /*
   * Verify the JWT.
   *
   * Do not use getSession() here for
   * authorization because session cookies
   * should not be trusted without validation.
   */
  const { data, error } =
    await supabase.auth.getClaims();

  const pathname =
    request.nextUrl.pathname;

  const isProtectedRoute =
    protectedRoutes.some(
      (route) =>
        pathname === route ||
        pathname.startsWith(
          `${route}/`,
        ),
    );

  /*
   * Redirect unauthenticated users away
   * from protected Ascend pages.
   */
  if (
    isProtectedRoute &&
    (error || !data?.claims)
  ) {
    const loginUrl =
      request.nextUrl.clone();

    loginUrl.pathname =
      "/auth/login";

    /*
     * Remember where the user originally
     * wanted to go.
     *
     * Example:
     *
     * /investments
     *
     * becomes:
     *
     * /auth/login?next=/investments
     */
    loginUrl.searchParams.set(
      "next",
      `${pathname}${request.nextUrl.search}`,
    );

    const redirectResponse =
      NextResponse.redirect(loginUrl);

    /*
     * IMPORTANT:
     * Preserve any Supabase cookies that may
     * have been refreshed before redirecting.
     */
    supabaseResponse.cookies
      .getAll()
      .forEach((cookie) => {
        redirectResponse.cookies.set(
          cookie,
        );
      });

    /*
     * Also preserve Supabase's authentication
     * cache headers on the new response.
     */
    for (const header of [
      "cache-control",
      "expires",
      "pragma",
    ]) {
      const value =
        supabaseResponse.headers.get(
          header,
        );

      if (value) {
        redirectResponse.headers.set(
          header,
          value,
        );
      }
    }

    return redirectResponse;
  }

  /*
   * Ascend contains private financial data.
   * Do not allow protected responses to be
   * stored in a shared/public cache.
   */
  if (isProtectedRoute) {
    supabaseResponse.headers.set(
      "Cache-Control",
      "private, no-store",
    );
  }

  return supabaseResponse;
}