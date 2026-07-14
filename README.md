# Elastic Path Management Center

A business-user console for Elastic Path Composable Commerce: sign in with
Commerce Manager credentials to manage accounts, orders and quotes, and place
orders on behalf of customers (account impersonation).

Built with Next.js 16 (App Router), React 19, Tailwind CSS v4,
`@epcc-sdk/sdks-shopper` and `@epcc-sdk/sdks-nextjs`.

## Features

- **Sign in** — OAuth `password` grant with Commerce Manager credentials;
  tokens live in httpOnly cookies, refreshed automatically by the proxy
  middleware. Multi-store users pick a store after login (`EP-ORG-ID` /
  `EP-STORE-ID` scoping).
- **Dashboard** — order/quote/account/member counts and recent orders.
- **Orders** — filterable list (status, payment, shipping, customer email),
  order detail with items and addresses, cancel / mark-fulfilled actions.
- **Quotes** — list and detail for the Quote API (`/v2/quotes`, cart-shaped),
  accept / reject / mark-active actions.
- **Accounts & members** — searchable account and member directories, account
  detail with members and order history, member detail with memberships.
- **Order on behalf (impersonation)** — mints an account management
  authentication token for a member via a throwaway password-profile
  credential (random password, deleted immediately after), then provides a
  CSR workspace: manage carts, browse the published catalog, place orders
  with manual-gateway payment (PO number supported), and view the account's
  orders. Multi-account members can switch account scope.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your values
npm run dev
```

Environment variables (`.env.local`):

| Variable | Purpose |
|---|---|
| `EPCC_ENDPOINT_URL` | Elastic Path API host (no protocol; gateway paths allowed) |
| `EPCC_CLIENT_ID` | Optional; reserved for shopper-context calls |
| `EPCC_PASSWORD_PROFILE_ID` | Optional; password profile used when minting impersonation tokens (defaults to the realm's first profile) |

Sign in with an Elastic Path business user (the same credentials as Commerce
Manager). The user needs permissions for orders, accounts, authentication
realms and quotes in the selected store.

## Architecture notes

- **Server-first**: every Elastic Path call happens on the server (server
  components + server actions). No tokens are exposed to the browser.
- `src/lib/ep/client.ts` creates a per-request `@epcc-sdk/sdks-shopper`
  client carrying the business-user bearer token, store scope headers, and —
  during impersonation — the `EP-Account-Management-Authentication-Token`
  header. `epFetch` covers the endpoints the SDK does not yet generate
  (business-user profile, authentication realms, quotes).
- `src/proxy.ts` (Next 16 middleware) gates all routes, refreshes the access
  token near expiry, and enforces store selection.
- Session, store selection and the impersonation token bundle are stored in
  httpOnly cookies (`mc_session`, `mc_store`, `mc_impersonation`). The
  impersonation cookie matches the `AccountMemberCredentials` shape from
  `@epcc-sdk/sdks-nextjs`.
