import Link from "next/link";
import { logoutAction } from "@/lib/actions/auth";
import type { Session, StoreSelection } from "@/lib/types";

export function Header({
  session,
  store,
}: {
  session: Session;
  store: StoreSelection;
}) {
  return (
    <header className="flex items-center justify-between border-b border-ink-200 bg-white px-6 py-3">
      <div className="text-sm text-ink-600">
        <span className="font-medium text-ink-900">{store.storeName}</span>
        {store.orgName ? (
          <span className="text-ink-400"> · {store.orgName}</span>
        ) : null}
        <Link
          href="/select-store"
          className="ml-3 text-xs font-medium text-brand-700 hover:text-brand-800"
        >
          Switch store
        </Link>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right leading-tight">
          <p className="text-sm font-medium text-ink-900">
            {session.user.name}
          </p>
          <p className="text-xs text-ink-500">{session.user.email}</p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:bg-ink-50"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
