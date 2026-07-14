"use client";

import { useEffect, useState, useTransition } from "react";
import {
  listPasswordProfilesAction,
  startImpersonationAction,
} from "@/lib/actions/impersonation";
import type { PasswordProfile } from "@/lib/ep/impersonation";
import { Button, ErrorPanel, Spinner } from "./ui";

export function ImpersonateButton({
  memberId,
  size = "md",
}: {
  memberId: string;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button size={size} onClick={() => setOpen(true)}>
        Impersonate
      </Button>
      {open ? (
        <ProfilePickerModal
          memberId={memberId}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function ProfilePickerModal({
  memberId,
  onClose,
}: {
  memberId: string;
  onClose: () => void;
}) {
  const [profiles, setProfiles] = useState<PasswordProfile[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, startTransition] = useTransition();

  useEffect(() => {
    listPasswordProfilesAction().then((result) => {
      if (result.ok) {
        const list = result.data ?? [];
        setProfiles(list);
        if (list.length > 0) setSelectedId(list[0].id);
        if (list.length === 0) {
          setError(
            "No password profiles exist in this store's Account Management realm. Create one in Commerce Manager first.",
          );
        }
      } else {
        setError(result.error);
        setProfiles([]);
      }
    });
  }, []);

  const start = () => {
    if (!selectedId) return;
    setError(null);
    startTransition(async () => {
      const result = await startImpersonationAction(memberId, selectedId);
      // On success the action redirects to /impersonate; only failures return.
      if (result && !result.ok) setError(result.error);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white text-left shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
          <h2 className="text-base font-semibold text-ink-950">
            Start impersonation
          </h2>
          <button
            onClick={onClose}
            className="text-ink-400 hover:text-ink-600"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <p className="text-sm text-ink-600">
            Choose the password profile used to mint the account token for
            this member.
          </p>

          {profiles === null ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : profiles.length > 0 ? (
            <ul className="space-y-2">
              {profiles.map((profile) => (
                <li key={profile.id}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-ink-200 px-4 py-3 text-sm has-checked:border-brand-500 has-checked:bg-brand-50">
                    <input
                      type="radio"
                      name="password-profile"
                      checked={selectedId === profile.id}
                      onChange={() => setSelectedId(profile.id)}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="font-medium text-ink-900">
                        {profile.name ?? "Unnamed profile"}
                      </span>
                      <span className="block text-xs text-ink-500">
                        {profile.username_format
                          ? `Username format: ${profile.username_format}`
                          : profile.id}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          ) : null}

          {error ? <ErrorPanel message={error} /> : null}

          <div className="flex justify-end gap-2 pb-1">
            <Button variant="secondary" onClick={onClose} disabled={starting}>
              Cancel
            </Button>
            <Button disabled={!selectedId || starting} onClick={start}>
              {starting ? "Starting…" : "Start impersonation"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
