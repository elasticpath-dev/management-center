import { redirect } from "next/navigation";
import { Sidebar } from "@/components/shell/Sidebar";
import { Header } from "@/components/shell/Header";
import { ImpersonationBanner } from "@/components/shell/ImpersonationBanner";
import {
  getImpersonation,
  getSession,
  getStoreSelection,
} from "@/lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const store = await getStoreSelection();
  if (!store) redirect("/select-store");
  const impersonation = await getImpersonation();

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        {impersonation ? (
          <ImpersonationBanner impersonation={impersonation} />
        ) : null}
        <Header session={session} store={store} />
        <main className="flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
