import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  createTemplate,
  startWorkoutFromTemplate,
} from "@/app/templates/actions";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: templates } = await supabase
    .from("workout_templates")
    .select("id, name")
    .eq("user_id", user.id)
    .eq("archived", false)
    .order("name");

  const templateIds = (templates ?? []).map((t) => t.id);
  const { data: exerciseCounts } =
    templateIds.length > 0
      ? await supabase
          .from("workout_template_exercises")
          .select("template_id")
          .in("template_id", templateIds)
      : { data: [] as { template_id: string }[] };

  const countByTemplateId = new Map<string, number>();
  for (const row of exerciseCounts ?? []) {
    countByTemplateId.set(
      row.template_id,
      (countByTemplateId.get(row.template_id) ?? 0) + 1,
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Saved Workouts</h1>
        <div className="flex items-center gap-3">
          <Link href="/programs" className="text-muted text-sm">
            Programs
          </Link>
          <Link href="/" className="text-muted text-sm">
            Dashboard
          </Link>
        </div>
      </header>

      <form action={createTemplate} className="flex gap-2">
        <input
          name="name"
          required
          placeholder="e.g. Push A"
          className="border-border bg-background focus-visible:ring-accent min-h-11 flex-1 rounded-lg border px-3 text-base outline-none focus-visible:ring-2"
        />
        <button
          type="submit"
          className="bg-accent text-accent-foreground min-h-11 rounded-lg px-4 text-sm font-semibold"
        >
          Create
        </button>
      </form>

      {!templates || templates.length === 0 ? (
        <p className="text-muted text-sm">
          Build a workout once, then start it in one tap next time.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {templates.map((t) => (
            <li
              key={t.id}
              className="border-border bg-surface flex items-center justify-between rounded-lg border px-3 py-2"
            >
              <Link href={`/templates/${t.id}`} className="flex-1">
                <span className="text-sm font-medium">{t.name}</span>
                <span className="text-muted block text-xs">
                  {countByTemplateId.get(t.id) ?? 0} exercises
                </span>
              </Link>
              <form action={startWorkoutFromTemplate.bind(null, t.id)}>
                <button
                  type="submit"
                  className="bg-accent text-accent-foreground min-h-9 rounded-lg px-3 text-xs font-semibold"
                >
                  Start
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
