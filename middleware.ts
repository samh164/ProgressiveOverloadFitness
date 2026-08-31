import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Match all request paths except Next.js internals and known static
    // files. Keep this pattern simple: an extra `|...$` alternative for
    // image extensions previously broke matching for any path with 3+
    // segments (e.g. /workout/[id]/summary) on Next.js 16.3.3 — middleware
    // silently never ran on those routes, bypassing the auth redirect.
    "/((?!_next/static|_next/image|favicon.ico|manifest.json).*)",
  ],
};
