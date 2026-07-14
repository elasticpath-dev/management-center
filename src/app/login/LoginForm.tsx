"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/actions/auth";
import { Button, ErrorPanel, Input, Spinner } from "@/components/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {state && !state.ok ? <ErrorPanel message={state.error} /> : null}
      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-medium text-ink-700"
        >
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@company.com"
        />
      </div>
      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-medium text-ink-700"
        >
          Password
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
        />
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <Spinner className="text-white" /> : null}
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
