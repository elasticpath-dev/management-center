import { getImpersonation } from "@/lib/session";
import { Card, LinkButton, PageHeader } from "@/components/ui";
import { ShopWorkspace } from "./ShopWorkspace";

export const metadata = { title: "Order on behalf" };

export default async function ImpersonatePage() {
  const impersonation = await getImpersonation();

  if (!impersonation) {
    return (
      <div>
        <PageHeader
          title="Order on behalf"
          description="Impersonate an account member to browse the catalog, build carts and place orders for them."
        />
        <Card className="px-6 py-14 text-center">
          <p className="text-sm font-medium text-ink-700">
            No active impersonation session
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">
            Find an account member and click “Impersonate” to start a session.
            A short-lived account token is minted for each account the member
            belongs to.
          </p>
          <div className="mt-6">
            <LinkButton href="/members" variant="primary">
              Browse members
            </LinkButton>
          </div>
        </Card>
      </div>
    );
  }

  // Key by the selected account: switching accounts remounts the workspace so
  // carts, catalog and orders all refetch under the new account token, and no
  // stale cart selection carries over.
  return (
    <ShopWorkspace key={impersonation.selected} impersonation={impersonation} />
  );
}
