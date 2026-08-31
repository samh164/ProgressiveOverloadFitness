import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createProgram } from "@/app/programs/actions";
import { createStarterPushPullLegs } from "@/app/programs/starter";

export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: programs } = await supabase
    .from("programs")
    .select("id, name, is_active")
    .eq("user_id", user.id)
    .eq("archived", false)
    .order("name");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Programs</h1>
        <Link href="/" className="text-muted text-sm">
          Dashboard
        </Link>
      </header>

      <p className="text-muted text-sm">
        Group your saved workouts into a rotation, like Push / Pull / Legs.
      </p>

      <form action={createProgram} className="flex gap-2">
        <input
          name="name"
          required
          placeholder="e.g. Push / Pull / Legs"
          className="border-border bg-background focus-visible:ring-accent min-h-11 flex-1 rounded-lg border px-3 text-base outline-none focus-visible:ring-2"
        />
        <button
          type="submit"
          className="bg-accent text-accent-foreground min-h-11 rounded-lg px-4 text-sm font-semibold"
        >
          Create
        </button>
      </form>

      <form action={createStarterPushPullLegs}>
        <button
          type="submit"
          className="border-border text-muted min-h-11 w-full rounded-lg border border-dashed text-sm"
        >
          Or quick-start a basic Push / Pull / Legs program
        </button>
      </form>

      {!programs || programs.length === 0 ? (
        <p className="text-muted text-sm">No programs yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {programs.map((p) => (
            <li key={p.id}>
              <Link
                href={`/programs/${p.id}`}
                className="border-border bg-surface flex items-center justify-between rounded-lg border px-3 py-2"
              >
                <span className="text-sm font-medium">{p.name}</span>
                {p.is_active ? (
                  <span className="bg-accent/15 text-accent rounded-full px-2 py-0.5 text-xs font-medium">
                    Active
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
