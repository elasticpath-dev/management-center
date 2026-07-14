import { UiPreview } from "./UiPreview";

export const metadata = { title: "UI kit preview" };

// Component gallery for the design system — no data, safe to keep public.
export default function UiPreviewPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="mb-1 text-xl font-semibold text-ink-950">UI kit preview</h1>
      <p className="mb-8 text-sm text-ink-500">
        All shared components in one place, for visual verification.
      </p>
      <UiPreview />
    </main>
  );
}
