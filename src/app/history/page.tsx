import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fetchAllSessions } from "@/lib/data/dashboard";

export const dynamic = "force-dynamic";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDuration(startedAt: string, endedAt: string | null): string {
  if (!endedAt) return "—";
  const minutes = Math.round(
    (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 60000,
  );
  return `${minutes} min`;
}

function monthKey(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const sessions = await fetchAllSessions(supabase, user.id);

  const groups = new Map<string, typeof sessions>();
  for (const session of sessions) {
    const key = monthKey(session.started_at);
    const list = groups.get(key) ?? [];
    list.push(session);
    groups.set(key, list);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">History</h1>
        <Link href="/" className="text-muted text-sm">
          Dashboard
        </Link>
      </header>

      {sessions.length === 0 ? (
        <p className="text-muted text-sm">No workouts finished yet.</p>
      ) : (
        [...groups.entries()].map(([month, monthSessions]) => (
          <section key={month} className="flex flex-col gap-2">
            <h2 className="text-muted text-sm font-semibold">{month}</h2>
            <ul className="flex flex-col gap-2">
              {monthSessions.map((s) => (
                <li key={s.id}>
                  <Link
                    href={
                      s.status === "completed"
                        ? `/workout/${s.id}/summary`
                        : "#"
                    }
                    className="border-border bg-surface flex flex-col gap-0.5 rounded-lg border px-3 py-2"
                  >
                    <span className="flex items-center justify-between text-sm">
                      <span className="font-medium">{s.name}</span>
                      <span className="text-muted">
                        {formatDate(s.started_at)}
                      </span>
                    </span>
                    <span className="text-muted text-xs">
                      {formatDuration(s.started_at, s.ended_at)}
                      {s.status === "discarded" ? " · discarded" : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
