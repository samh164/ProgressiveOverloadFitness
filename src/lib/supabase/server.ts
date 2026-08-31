import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Supabase client for use in Server Components, Route Handlers, and Server
 * Actions. Respects RLS via the anon key plus the caller's session cookies.
 *
 * Calling `setAll` from a Server Component (rather than a Route Handler or
 * Server Action) throws; that's expected when a component only reads the
 * session, and is safe to ignore because `middleware.ts` refreshes the
 * session cookie on every request.
 */
export async function createClient() {
  const env = getPublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component; middleware handles refresh instead.
          }
        },
      },
    },
  );
}
