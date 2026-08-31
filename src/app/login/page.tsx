import { LoginForm } from "@/components/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next =
    typeof params.next === "string" && params.next.startsWith("/")
      ? params.next
      : "/";
  const hasError = params.error !== undefined;

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-center text-2xl font-semibold">Fitness</h1>
        <p className="text-muted mb-8 text-center text-sm">
          Sign in with a magic link.
        </p>

        {hasError ? (
          <p role="alert" className="text-danger mb-4 text-center text-sm">
            Sign-in link was invalid or expired. Request a new one below.
          </p>
        ) : null}

        <LoginForm next={next} />
      </div>
    </main>
  );
}
