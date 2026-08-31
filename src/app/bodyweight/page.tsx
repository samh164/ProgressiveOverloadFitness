import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logBodyweight, deleteBodyweightEntry } from "@/app/bodyweight/actions";
import { BodyweightChart } from "@/components/bodyweight/bodyweight-chart";
import { kgToLb } from "@/lib/domain/units";

export const dynamic = "force-dynamic";

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

interface BodyweightEntryRow {
  weight_kg: number;
  measured_at: string;
}

/** Not a component — safe to call `Date.now()` here. */
function computeBodyweightStats(entries: BodyweightEntryRow[]) {
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
  const ninetyDaysAgo = now - 90 * 24 * 60 * 60 * 1000;

  const sevenDayAvgKg = average(
    entries
      .filter((e) => new Date(e.measured_at).getTime() >= sevenDaysAgo)
      .map((e) => e.weight_kg),
  );

  function trendOverWindow(windowStart: number): number | null {
    const inWindow = entries.filter(
      (e) => new Date(e.measured_at).getTime() >= windowStart,
    );
    if (inWindow.length < 2) return null;
    const latest = inWindow[0].weight_kg;
    const oldest = inWindow[inWindow.length - 1].weight_kg;
    return latest - oldest;
  }

  return {
    sevenDayAvgKg,
    thirtyDayTrendKg: trendOverWindow(thirtyDaysAgo),
    ninetyDayTrendKg: trendOverWindow(ninetyDaysAgo),
  };
}

export default async function BodyweightPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: entries }] = await Promise.all([
    supabase
      .from("profiles")
      .select("preferred_weight_unit")
      .eq("id", user.id)
      .single(),
    supabase
      .from("bodyweight_entries")
      .select("id, weight_kg, measured_at, notes")
      .eq("user_id", user.id)
      .order("measured_at", { ascending: false }),
  ]);

  const unit = profile?.preferred_weight_unit === "lb" ? "lb" : "kg";
  const toDisplay = (kg: number) => (unit === "lb" ? kgToLb(kg) : kg);
  const round1 = (n: number) => Math.round(n * 10) / 10;

  const all = entries ?? [];
  const { sevenDayAvgKg, thirtyDayTrendKg, ninetyDayTrendKg } =
    computeBodyweightStats(all);

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Bodyweight</h1>
        <Link href="/" className="text-muted text-sm">
          Dashboard
        </Link>
      </header>

      <form action={logBodyweight} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input
            name="weight"
            type="number"
            inputMode="decimal"
            step="0.1"
            required
            placeholder={`Weight (${unit})`}
            className="border-border bg-background focus-visible:ring-accent min-h-11 flex-1 rounded-lg border px-3 text-base outline-none focus-visible:ring-2"
          />
          <input type="hidden" name="unit" value={unit} />
          <input
            name="measuredAt"
            type="date"
            defaultValue={todayIso}
            className="border-border bg-background focus-visible:ring-accent min-h-11 rounded-lg border px-3 text-base outline-none focus-visible:ring-2"
          />
        </div>
        <input
          name="note"
          placeholder="Note (optional)"
          className="border-border bg-background focus-visible:ring-accent min-h-11 rounded-lg border px-3 text-base outline-none focus-visible:ring-2"
        />
        <button
          type="submit"
          className="bg-accent text-accent-foreground min-h-11 rounded-lg text-sm font-semibold"
        >
          Log Weight
        </button>
      </form>

      {all.length > 0 ? (
        <section className="grid grid-cols-3 gap-2 text-center">
          <div className="border-border bg-surface rounded-lg border p-2">
            <p className="text-muted text-xs">Latest</p>
            <p className="text-lg font-semibold">
              {round1(toDisplay(all[0].weight_kg))}
            </p>
          </div>
          <div className="border-border bg-surface rounded-lg border p-2">
            <p className="text-muted text-xs">7D Avg</p>
            <p className="text-lg font-semibold">
              {sevenDayAvgKg ? round1(toDisplay(sevenDayAvgKg)) : "—"}
            </p>
          </div>
          <div className="border-border bg-surface rounded-lg border p-2">
            <p className="text-muted text-xs">30D Trend</p>
            <p className="text-lg font-semibold">
              {thirtyDayTrendKg !== null
                ? `${thirtyDayTrendKg >= 0 ? "+" : ""}${round1(toDisplay(thirtyDayTrendKg))}`
                : "—"}
            </p>
          </div>
        </section>
      ) : null}

      {ninetyDayTrendKg !== null ? (
        <p className="text-muted text-sm">
          90-day trend: {ninetyDayTrendKg >= 0 ? "+" : ""}
          {round1(toDisplay(ninetyDayTrendKg))}
          {unit}
        </p>
      ) : null}

      <BodyweightChart
        points={[...all]
          .reverse()
          .map((e) => ({ measuredAt: e.measured_at, weightKg: e.weight_kg }))}
        unit={unit}
      />

      {all.length === 0 ? (
        <p className="text-muted text-sm">
          Log your first entry above to start tracking.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {all.map((e) => (
            <li
              key={e.id}
              className="border-border bg-surface flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
            >
              <div>
                <span className="font-medium">
                  {round1(toDisplay(e.weight_kg))}
                  {unit}
                </span>
                <span className="text-muted ml-2">
                  {new Date(e.measured_at).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                {e.notes ? (
                  <span className="text-muted block text-xs">{e.notes}</span>
                ) : null}
              </div>
              <form action={deleteBodyweightEntry.bind(null, e.id)}>
                <button type="submit" className="text-muted text-xs">
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
