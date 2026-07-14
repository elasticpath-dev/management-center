import Link from "next/link";
import { redirect } from "next/navigation";
import {
  fetchOrganizationStores,
  fetchUserOrganizations,
  fetchUserStores,
} from "@/lib/ep/auth";
import { getSession } from "@/lib/session";
import { selectStoreAction } from "@/lib/actions/auth";
import { Button, Card } from "@/components/ui";

export const metadata = { title: "Select store" };

export default async function SelectStorePage({
  searchParams,
}: {
  searchParams: Promise<{ org?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { org } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <div className="w-full max-w-xl">
        {org ? (
          <OrganizationStores token={session.accessToken} orgId={org} />
        ) : (
          <OrganizationList
            token={session.accessToken}
            userName={session.user.name}
          />
        )}
      </div>
    </main>
  );
}

async function OrganizationList({
  token,
  userName,
}: {
  token: string;
  userName: string;
}) {
  const [organizations, stores] = await Promise.all([
    fetchUserOrganizations(token).catch(() => []),
    fetchUserStores(token).catch(() => []),
  ]);
  const standaloneStores = stores.filter((store) => !store.organizationId);

  return (
    <>
      <h1 className="text-xl font-semibold text-ink-950">
        Select an organization
      </h1>
      <p className="mt-1 text-sm text-ink-500">
        {userName}, choose an organization to see its stores.
      </p>

      {organizations.length > 0 ? (
        <Card className="mt-6 divide-y divide-ink-100">
          {organizations.map((organization) => (
            <Link
              key={organization.id}
              href={`/select-store?org=${organization.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-ink-50"
            >
              <div>
                <p className="text-sm font-medium text-ink-900">
                  {organization.name}
                </p>
                <p className="text-xs text-ink-500">
                  {organization.description || "Organization"}
                  <span className="text-ink-300"> · {organization.id}</span>
                </p>
              </div>
              <span className="text-sm font-medium text-brand-700">
                View stores →
              </span>
            </Link>
          ))}
        </Card>
      ) : (
        <Card className="mt-6">
          <p className="px-5 py-8 text-center text-sm text-ink-500">
            Your user does not belong to any organization.
          </p>
        </Card>
      )}

      {standaloneStores.length > 0 ? (
        <>
          <h2 className="mt-8 text-sm font-semibold text-ink-700">
            Standalone stores
          </h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Stores not attached to an organization.
          </p>
          <Card className="mt-3 divide-y divide-ink-100">
            {standaloneStores.map((store) => (
              <form
                key={store.id}
                action={selectStoreAction}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <input type="hidden" name="storeId" value={store.id} />
                <div>
                  <p className="text-sm font-medium text-ink-900">
                    {store.name}
                  </p>
                  <p className="text-xs text-ink-400">{store.id}</p>
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  Manage
                </Button>
              </form>
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
}

async function OrganizationStores({
  token,
  orgId,
}: {
  token: string;
  orgId: string;
}) {
  const [organizations, stores] = await Promise.all([
    fetchUserOrganizations(token).catch(() => []),
    fetchOrganizationStores(token, orgId).catch(() => []),
  ]);
  const organization = organizations.find((org) => org.id === orgId);

  return (
    <>
      <Link
        href="/select-store"
        className="text-xs font-medium text-ink-500 hover:text-ink-700"
      >
        ← All organizations
      </Link>
      <h1 className="mt-1 text-xl font-semibold text-ink-950">
        {organization?.name ?? "Organization"}
      </h1>
      <p className="mt-1 text-sm text-ink-500">
        Choose which store to manage.
      </p>
      <Card className="mt-6 divide-y divide-ink-100">
        {stores.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-500">
            No stores found in this organization (or your user has no access
            to them).
          </p>
        ) : (
          stores.map((store) => (
            <form
              key={store.id}
              action={selectStoreAction}
              className="flex items-center justify-between gap-4 px-5 py-4"
            >
              <input type="hidden" name="storeId" value={store.id} />
              <input type="hidden" name="orgId" value={orgId} />
              <div>
                <p className="text-sm font-medium text-ink-900">
                  {store.name}
                </p>
                <p className="text-xs text-ink-400">{store.id}</p>
              </div>
              <Button type="submit" variant="secondary" size="sm">
                Manage
              </Button>
            </form>
          ))
        )}
      </Card>
    </>
  );
}
