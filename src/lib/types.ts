// Business-user session persisted in an httpOnly cookie.
export type Session = {
  accessToken: string;
  refreshToken?: string;
  // Unix seconds when the access token expires.
  expires: number;
  user: {
    id: string;
    name: string;
    email: string;
  };
};

// Org/store scope for API calls, persisted in an httpOnly cookie.
export type StoreSelection = {
  storeId: string;
  storeName: string;
  orgId?: string;
  orgName?: string;
};

export type EpStore = {
  id: string;
  name: string;
  organizationId?: string;
  organizationName?: string;
};

// One account management authentication token, minted per account the
// impersonated member belongs to. Shape matches @epcc-sdk/sdks-nextjs
// AccountMemberCredential.
export type ImpersonatedAccount = {
  account_id: string;
  account_name: string;
  expires: string;
  token: string;
  type: "account_management_authentication_token";
};

// Impersonation session persisted in an httpOnly cookie. Superset of the
// @epcc-sdk/sdks-nextjs AccountMemberCredentials shape.
export type ImpersonationSession = {
  accounts: Record<string, ImpersonatedAccount>;
  selected: string;
  accountMemberId: string;
  memberName: string;
  memberEmail: string;
};

export type AccountSummary = {
  id: string;
  name: string;
  legal_name?: string;
  registration_id?: string;
  external_ref?: string;
  created_at?: string;
};

export type AccountMemberSummary = {
  id: string;
  name?: string;
  email: string;
  created_at?: string;
};

export type QuoteRecord = {
  id: string;
  name?: string;
  description?: string;
  status?: string;
  contact?: { name?: string; email?: string };
  meta?: {
    display_price?: {
      with_tax?: { amount: number; currency: string; formatted: string };
      without_tax?: { amount: number; currency: string; formatted: string };
    };
    timestamps?: { created_at?: string; updated_at?: string };
  };
  [key: string]: unknown;
};

export type PageMeta = {
  currentPage: number;
  pageLimit: number;
  totalResults: number;
  totalPages: number;
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };
