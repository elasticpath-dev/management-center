import Link from "next/link";
import { endImpersonationAction } from "@/lib/actions/impersonation";
import type { ImpersonationSession } from "@/lib/types";

export function ImpersonationBanner({
  impersonation,
}: {
  impersonation: ImpersonationSession;
}) {
  const account = impersonation.accounts[impersonation.selected];
  return (
    <div className="flex items-center justify-between gap-4 bg-amber-400 px-6 py-2 text-sm text-amber-950">
      <p>
        Ordering on behalf of{" "}
        <strong>{impersonation.memberName || impersonation.memberEmail}</strong>{" "}
        ({account.account_name})
      </p>
      <div className="flex items-center gap-3">
        <Link href="/impersonate" className="font-semibold underline">
          Open workspace
        </Link>
        <form action={endImpersonationAction}>
          <button
            type="submit"
            className="rounded-md bg-amber-950 px-2.5 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-900"
          >
            End session
          </button>
        </form>
      </div>
    </div>
  );
}
