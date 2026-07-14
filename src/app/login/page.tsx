import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/");

  return (
    <main className="flex min-h-screen">
      <section className="hidden flex-1 flex-col justify-between bg-ink-950 p-10 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-ink-950">
            EP
          </span>
          <span className="text-sm font-semibold">Elastic Path</span>
        </div>
        <div>
          <h1 className="max-w-md text-3xl font-semibold leading-tight">
            Management Center
          </h1>
          <p className="mt-4 max-w-md text-ink-300">
            Manage accounts, orders and quotes, and place orders on behalf of
            your customers — all against your Elastic Path Composable Commerce
            store.
          </p>
        </div>
        <p className="text-xs text-ink-500">
          Sign in with your Commerce Manager credentials.
        </p>
      </section>
      <section className="flex flex-1 items-center justify-center bg-white px-6">
        <div className="w-full max-w-sm">
          <h2 className="text-xl font-semibold text-ink-950">Sign in</h2>
          <p className="mt-1 text-sm text-ink-500">
            Use your Elastic Path business-user credentials.
          </p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
