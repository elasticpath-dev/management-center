import {
  addCustomDiscountToCartItem,
  bulkAddCustomDiscountsToCart,
  checkoutApi,
  configureByContextProduct,
  createACart,
  deleteACartItem,
  deleteCustomDiscountFromCart,
  deleteCustomDiscountFromCartItem,
  extractProductImage,
  getByContextAllProducts,
  getByContextChildProducts,
  getByContextProduct,
  getV2AccountAddresses,
  manageCarts,
  paymentSetup,
  updateACart,
  updateACartItem,
  type IncludedResponse,
  type Product,
} from "@epcc-sdk/sdks-shopper";
import { epClient, epFetch, type EpContext } from "./client";

// Everything here runs with an EP-Account-Management-Authentication-Token
// header (ctx.accountToken), i.e. on behalf of the impersonated member.

export type CartSummary = {
  id: string;
  name?: string;
  total?: string;
  // Total before discounts — shown struck through when it differs from total.
  originalTotal?: string;
  // Raw total in cents — the base for percentage-off cart discounts.
  totalCents?: number;
  itemCount: number;
  updatedAt?: string;
  items: CartItem[];
  // Whether CSR price overrides (custom discounts) are enabled on this cart.
  customDiscountsEnabled: boolean;
  customDiscounts: CartCustomDiscount[];
};

export type CartCustomDiscount = {
  id: string;
  description?: string;
  amount?: string;
};

export type CartBundleComponent = {
  componentName: string;
  productName: string;
  quantity: number;
  unitPrice?: string;
  lineTotal?: string;
};

export type CartItem = {
  id: string;
  productId?: string;
  name?: string;
  sku?: string;
  quantity: number;
  unitPrice?: string;
  total?: string;
  // Line total before discounts — shown struck through when it differs.
  originalTotal?: string;
  // Raw line total in cents — the base for percentage-off item discounts.
  totalCents?: number;
  imageHref?: string;
  bundleComponents?: CartBundleComponent[];
  customDiscounts?: CartCustomDiscount[];
};

type RawCartItem = {
  id: string;
  product_id?: string;
  name?: string;
  sku?: string;
  quantity?: number;
  unit_price?: { amount?: number };
  image?: { href?: string };
  bundle_configuration?: {
    selected_options?: Record<string, Record<string, number>>;
    component_products?: Array<{
      id?: string;
      attributes?: { name?: string };
      meta?: {
        display_price?: {
          with_tax?: { formatted?: string };
          without_tax?: { formatted?: string };
        };
        display_price_extended?: {
          with_tax?: { value?: { formatted?: string } };
          without_tax?: { value?: { formatted?: string } };
        };
      };
    }>;
  };
  components?: Record<string, { name?: string }>;
  relationships?: {
    custom_discounts?: { data?: Array<{ id?: string }> | null };
  };
  meta?: {
    display_price?: {
      with_tax?: {
        unit?: { formatted?: string };
        value?: { amount?: number; formatted?: string };
      };
      without_discount?: {
        value?: { amount?: number; formatted?: string };
      };
    };
  };
};

function mapBundleComponents(
  item: RawCartItem,
): CartBundleComponent[] | undefined {
  const selectedOptions = item.bundle_configuration?.selected_options;
  if (!selectedOptions) return undefined;
  const componentProducts = item.bundle_configuration?.component_products ?? [];
  const componentNames = item.components ?? {};

  const result: CartBundleComponent[] = [];
  for (const [componentKey, selections] of Object.entries(selectedOptions)) {
    const componentName = componentNames[componentKey]?.name ?? componentKey;
    for (const [productId, quantity] of Object.entries(selections)) {
      const product = componentProducts.find((p) => p.id === productId);
      const displayPrice = product?.meta?.display_price;
      const extendedPrice = product?.meta?.display_price_extended;
      result.push({
        componentName,
        productName: product?.attributes?.name ?? productId,
        quantity,
        unitPrice:
          displayPrice?.with_tax?.formatted ??
          displayPrice?.without_tax?.formatted,
        lineTotal:
          extendedPrice?.with_tax?.value?.formatted ??
          extendedPrice?.without_tax?.value?.formatted,
      });
    }
  }
  return result.length > 0 ? result : undefined;
}

type RawCart = {
  id: string;
  name?: string;
  is_quote?: boolean;
  discount_settings?: { custom_discounts_enabled?: boolean };
  meta?: {
    display_price?: {
      with_tax?: { amount?: number; formatted?: string };
      without_discount?: { amount?: number; formatted?: string };
    };
    timestamps?: { updated_at?: string };
  };
  relationships?: {
    items?: { data?: Array<{ id: string }> | null };
    custom_discounts?: { data?: Array<{ id?: string }> | null };
  };
};

type RawCustomDiscount = {
  id: string;
  description?: string;
  amount?: number | { amount?: number; formatted?: string };
  relationships?: {
    item?: { data?: { id?: string } };
  };
};

function mapCustomDiscount(discount: RawCustomDiscount): CartCustomDiscount {
  const amount =
    typeof discount.amount === "object"
      ? (discount.amount?.formatted ??
        (discount.amount?.amount !== undefined
          ? String(discount.amount.amount)
          : undefined))
      : discount.amount !== undefined
        ? String(discount.amount)
        : undefined;
  return { id: discount.id, description: discount.description, amount };
}

function mapItems(items: RawCartItem[] | undefined): CartItem[] {
  return (items ?? [])
    .filter((item) => item.unit_price !== undefined)
    .map((item) => ({
      id: item.id,
      productId: item.product_id,
      name: item.name,
      sku: item.sku,
      quantity: item.quantity ?? 0,
      unitPrice: item.meta?.display_price?.with_tax?.unit?.formatted,
      total: item.meta?.display_price?.with_tax?.value?.formatted,
      originalTotal:
        item.meta?.display_price?.without_discount?.value?.formatted,
      totalCents: item.meta?.display_price?.with_tax?.value?.amount,
      imageHref: item.image?.href,
      bundleComponents: mapBundleComponents(item),
    }));
}

export async function listCarts(ctx: EpContext): Promise<CartSummary[]> {
  const res = await epFetch<{
    data?: RawCart[];
    included?: { items?: RawCartItem[] };
  }>("/v2/carts?page[limit]=100", { ctx });
  return (res.data ?? [])
    .filter((cart) => !cart.is_quote)
    .map((cart) => ({
      id: cart.id,
      name: cart.name,
      total: cart.meta?.display_price?.with_tax?.formatted,
      itemCount: cart.relationships?.items?.data?.length ?? 0,
      updatedAt: cart.meta?.timestamps?.updated_at,
      items: [],
      customDiscountsEnabled:
        cart.discount_settings?.custom_discounts_enabled ?? false,
      customDiscounts: [],
    }));
}

export async function getCart(
  ctx: EpContext,
  cartId: string,
): Promise<CartSummary | null> {
  // Item-level custom discounts are only reliably returned by the items
  // endpoint with include=custom_discounts; the cart endpoint's include
  // carries the cart-level ones. Fetch both and merge.
  const [cartRes, itemsRes] = await Promise.all([
    epFetch<{
      data?: RawCart;
      included?: {
        items?: RawCartItem[];
        custom_discounts?: RawCustomDiscount[];
      };
    }>(`/v2/carts/${cartId}?include=items,custom_discounts`, { ctx }),
    epFetch<{
      data?: RawCartItem[];
      included?: { custom_discounts?: RawCustomDiscount[] };
    }>(`/v2/carts/${cartId}/items?include=custom_discounts`, { ctx }),
  ]);
  const cart = cartRes.data;
  if (!cart) return null;
  const rawItems = itemsRes.data ?? cartRes.included?.items ?? [];
  const items = mapItems(rawItems);

  // Every discount object seen in either response, deduplicated by id.
  const discountsById = new Map<string, RawCustomDiscount>();
  for (const discount of [
    ...(itemsRes.included?.custom_discounts ?? []),
    ...(cartRes.included?.custom_discounts ?? []),
  ]) {
    if (!discountsById.has(discount.id)) {
      discountsById.set(discount.id, discount);
    }
  }

  // Attribute to items via each item's relationships.custom_discounts, with
  // the discount's own relationships.item as a fallback.
  const itemLevelIds = new Set<string>();
  for (const rawItem of rawItems) {
    const ownIds = new Set(
      (rawItem.relationships?.custom_discounts?.data ?? [])
        .map((d) => d?.id)
        .filter((id): id is string => Boolean(id)),
    );
    for (const discount of discountsById.values()) {
      if (discount.relationships?.item?.data?.id === rawItem.id) {
        ownIds.add(discount.id);
      }
    }
    if (ownIds.size > 0) {
      const item = items.find((mapped) => mapped.id === rawItem.id);
      if (item) {
        item.customDiscounts = [...ownIds]
          .map((id) => discountsById.get(id))
          .filter((d): d is RawCustomDiscount => Boolean(d))
          .map(mapCustomDiscount);
      }
      ownIds.forEach((id) => itemLevelIds.add(id));
    }
  }

  // Cart-level: prefer the cart's own relationship list; otherwise treat
  // everything not claimed by an item as cart-level so nothing is hidden.
  const cartRelationshipIds = (
    cart.relationships?.custom_discounts?.data ?? []
  )
    .map((d) => d?.id)
    .filter((id): id is string => Boolean(id));
  const cartDiscounts = (
    cartRelationshipIds.length > 0
      ? cartRelationshipIds
          .map((id) => discountsById.get(id))
          .filter((d): d is RawCustomDiscount => Boolean(d))
      : [...discountsById.values()].filter(
          (discount) => !itemLevelIds.has(discount.id),
        )
  ).map(mapCustomDiscount);

  return {
    id: cart.id,
    name: cart.name,
    total: cart.meta?.display_price?.with_tax?.formatted,
    originalTotal: cart.meta?.display_price?.without_discount?.formatted,
    totalCents: cart.meta?.display_price?.with_tax?.amount,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    updatedAt: cart.meta?.timestamps?.updated_at,
    items,
    customDiscountsEnabled:
      cart.discount_settings?.custom_discounts_enabled ?? false,
    customDiscounts: cartDiscounts,
  };
}

// ── CSR price overrides (custom discounts) ────────────────────────────────────

export async function setCustomDiscountsEnabled(
  ctx: EpContext,
  cartId: string,
  enabled: boolean,
) {
  await updateACart({
    client: epClient(ctx),
    path: { cartID: cartId },
    body: {
      data: {
        discount_settings: { custom_discounts_enabled: enabled },
      },
    } as never,
    throwOnError: true,
  });
}

function discountBody(
  ctx: EpContext,
  options: { description: string; amountCents: number },
) {
  return {
    type: "custom_discount",
    // Custom discount amounts must be negative.
    amount: -Math.abs(Math.round(options.amountCents)),
    description: options.description,
    discount_code: "csr_price_override",
    discount_engine: "Management Center",
    external_id: `applied-by-${ctx.session.user.email}`,
  };
}

export async function addCartCustomDiscount(
  ctx: EpContext,
  cartId: string,
  options: { description: string; amountCents: number },
) {
  await bulkAddCustomDiscountsToCart({
    client: epClient(ctx),
    path: { cartID: cartId },
    body: { data: [discountBody(ctx, options)] } as never,
    throwOnError: true,
  });
}

export async function addItemCustomDiscount(
  ctx: EpContext,
  cartId: string,
  itemId: string,
  options: { description: string; amountCents: number },
) {
  await addCustomDiscountToCartItem({
    client: epClient(ctx),
    path: { cartID: cartId, cartitemID: itemId },
    body: { data: discountBody(ctx, options) } as never,
    throwOnError: true,
  });
}

export async function removeCartCustomDiscount(
  ctx: EpContext,
  cartId: string,
  discountId: string,
) {
  await deleteCustomDiscountFromCart({
    client: epClient(ctx),
    path: { cartID: cartId, customdiscountID: discountId },
    throwOnError: true,
  });
}

export async function removeItemCustomDiscount(
  ctx: EpContext,
  cartId: string,
  itemId: string,
  discountId: string,
) {
  await deleteCustomDiscountFromCartItem({
    client: epClient(ctx),
    path: { cartID: cartId, cartitemID: itemId, customdiscountID: discountId },
    throwOnError: true,
  });
}

export async function createCart(
  ctx: EpContext,
  name: string,
): Promise<string> {
  const res = await createACart({
    client: epClient(ctx),
    body: {
      data: { name, description: "Created from Management Center" },
    } as never,
    throwOnError: true,
  });
  const id = (res.data as { data?: { id?: string } })?.data?.id;
  if (!id) throw new Error("Cart creation returned no id.");
  return id;
}

export async function deleteCart(ctx: EpContext, cartId: string) {
  await epFetch(`/v2/carts/${cartId}`, { ctx, method: "DELETE" });
}

export async function addProductToCart(
  ctx: EpContext,
  cartId: string,
  productId: string,
  quantity: number,
  bundleConfiguration?: BundleSelections,
) {
  await manageCarts({
    client: epClient(ctx),
    path: { cartID: cartId },
    body: {
      data: {
        type: "cart_item",
        id: productId,
        quantity,
        ...(bundleConfiguration
          ? { bundle_configuration: { selected_options: bundleConfiguration } }
          : {}),
      },
    } as never,
    throwOnError: true,
  });
}

export async function updateCartItemQuantity(
  ctx: EpContext,
  cartId: string,
  itemId: string,
  quantity: number,
) {
  await updateACartItem({
    client: epClient(ctx),
    path: { cartID: cartId, cartitemID: itemId },
    body: { data: { type: "cart_item", id: itemId, quantity } } as never,
    throwOnError: true,
  });
}

export async function removeCartItem(
  ctx: EpContext,
  cartId: string,
  itemId: string,
) {
  await deleteACartItem({
    client: epClient(ctx),
    path: { cartID: cartId, cartitemID: itemId },
    throwOnError: true,
  });
}

// ── Catalog (shopper context of the impersonated account) ────────────────────

export type CatalogProduct = {
  id: string;
  name?: string;
  sku?: string;
  description?: string;
  price?: string;
  originalPrice?: string;
  imageHref?: string;
  hasVariations: boolean;
  isBundle: boolean;
  commodityType?: string;
};

export type VariationOption = {
  id: string;
  name: string;
  description?: string;
};

export type ProductVariation = {
  id: string;
  name: string;
  options: VariationOption[];
};

export type BundleOption = {
  id: string;
  name: string;
  sku?: string;
  imageHref?: string;
  quantity: number;
  min?: number;
  max?: number;
  sortOrder: number;
  isDefault: boolean;
  price?: string;
  originalPrice?: string;
};

export type BundleComponentGroup = {
  key: string;
  name: string;
  min: number;
  max: number;
  sortOrder: number;
  options: BundleOption[];
};

// componentKey → productId → quantity, the shape the cart API expects in
// bundle_configuration.selected_options.
export type BundleSelections = Record<string, Record<string, number>>;

export type ProductDetail = {
  id: string;
  name?: string;
  sku?: string;
  description?: string;
  price?: string;
  originalPrice?: string;
  imageHref?: string;
  productType?: string;
  commodityType?: string;
  variations?: ProductVariation[];
  variationMatrix?: Record<string, unknown>;
  isBundle: boolean;
  components?: BundleComponentGroup[];
};

function displayPrice(meta: Product["meta"]): {
  price?: string;
  originalPrice?: string;
} {
  return {
    price:
      meta?.display_price?.without_tax?.formatted ??
      meta?.display_price?.with_tax?.formatted,
    originalPrice:
      meta?.original_display_price?.without_tax?.formatted ??
      meta?.original_display_price?.with_tax?.formatted,
  };
}

function isBundleProduct(product: Product): boolean {
  return (
    !!product.meta?.product_types?.includes("bundle") ||
    !!(
      product.attributes?.components &&
      Object.keys(product.attributes.components).length > 0
    )
  );
}

function toCatalogProduct(
  product: Product,
  included?: IncludedResponse,
): CatalogProduct {
  const image = extractProductImage(product, included?.main_images);
  const matrix = product.meta?.variation_matrix as
    | Record<string, unknown>
    | undefined;
  return {
    id: product.id ?? "",
    name: product.attributes?.name,
    sku: product.attributes?.sku,
    description: product.attributes?.description,
    ...displayPrice(product.meta),
    imageHref: image?.link?.href,
    hasVariations: !!matrix && Object.keys(matrix).length > 0,
    isBundle: isBundleProduct(product),
    commodityType: product.attributes?.commodity_type,
  };
}

export async function browseProducts(
  ctx: EpContext,
  { search, page = 1 }: { search?: string; page?: number },
): Promise<{ products: CatalogProduct[]; totalPages: number }> {
  const limit = 12;
  // Child products are reachable through their parent's quick view; the grid
  // shows only standard, parent and bundle products.
  const typeFilter = "in(product_types,standard,parent,bundle)";
  const res = await getByContextAllProducts({
    client: epClient(ctx),
    query: {
      include: ["main_image" as never],
      "page[limit]": BigInt(limit),
      "page[offset]": BigInt((page - 1) * limit),
      filter: search ? `like(name,*${search}*):${typeFilter}` : typeFilter,
    },
    throwOnError: true,
  });
  const body = res.data as {
    data?: Product[];
    included?: IncludedResponse;
    meta?: { results?: { total?: number } };
  };
  const total = body?.meta?.results?.total ?? 0;
  return {
    products: (body?.data ?? []).map((product) =>
      toCatalogProduct(product, body?.included),
    ),
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

function toProductDetail(
  product: Product,
  included?: IncludedResponse,
): ProductDetail {
  const image = extractProductImage(product, included?.main_images);
  const isBundle = isBundleProduct(product);

  let components: BundleComponentGroup[] | undefined;
  if (isBundle && product.attributes?.components) {
    const componentProducts = new Map<string, Product>();
    for (const componentProduct of included?.component_products ?? []) {
      if (componentProduct.id) {
        componentProducts.set(componentProduct.id, componentProduct);
      }
    }
    components = Object.entries(product.attributes.components)
      .map(([key, component]) => ({
        key,
        name: component.name ?? key,
        min: component.min ?? 1,
        max: component.max ?? 1,
        sortOrder: component.sort_order ?? 0,
        options: (component.options ?? [])
          .filter((option) => option.id)
          .map((option) => {
            const optionProduct = componentProducts.get(option.id!);
            const optionImage = optionProduct
              ? extractProductImage(optionProduct, included?.main_images)
              : undefined;
            return {
              id: option.id!,
              name: optionProduct?.attributes?.name ?? option.id!,
              sku: optionProduct?.attributes?.sku,
              imageHref: optionImage?.link?.href,
              quantity: option.quantity ?? option.min ?? 1,
              min: option.min ?? undefined,
              max: option.max ?? undefined,
              sortOrder: option.sort_order ?? 0,
              isDefault: option.default ?? false,
              ...displayPrice(optionProduct?.meta),
            };
          })
          .sort((a, b) => a.sortOrder - b.sortOrder),
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  const variations: ProductVariation[] = (product.meta?.variations ?? [])
    .map((variation) => ({
      id: variation.id ?? "",
      name: variation.name ?? "",
      options: (variation.options ?? []).map((option) => ({
        id: option.id ?? "",
        name: option.name ?? "",
        description: option.description ?? undefined,
      })),
    }))
    .filter((variation) => variation.id && variation.options.length > 0);

  return {
    id: product.id ?? "",
    name: product.attributes?.name,
    sku: product.attributes?.sku,
    description: product.attributes?.description,
    ...displayPrice(product.meta),
    imageHref: image?.link?.href,
    productType: product.meta?.product_types?.[0],
    commodityType: product.attributes?.commodity_type,
    variations: variations.length > 0 ? variations : undefined,
    variationMatrix: product.meta?.variation_matrix as
      | Record<string, unknown>
      | undefined,
    isBundle,
    components,
  };
}

export async function getProductDetail(
  ctx: EpContext,
  productId: string,
): Promise<ProductDetail | null> {
  const res = await getByContextProduct({
    client: epClient(ctx),
    path: { product_id: productId },
    query: {
      include: ["main_image", "files", "component_products"] as never,
    },
    throwOnError: true,
  });
  const body = res.data as {
    data?: Product;
    included?: IncludedResponse;
  };
  if (!body?.data) return null;
  return toProductDetail(body.data, body.included);
}

// All child products of a parent (variation) product, in the impersonated
// account's catalog context.
export async function listChildProducts(
  ctx: EpContext,
  parentProductId: string,
): Promise<CatalogProduct[]> {
  const res = await getByContextChildProducts({
    client: epClient(ctx),
    path: { product_id: parentProductId },
    query: {
      include: ["main_image" as never],
      "page[limit]": BigInt(100),
    } as never,
    throwOnError: true,
  });
  const body = res.data as {
    data?: Product[];
    included?: IncludedResponse;
  };
  return (body?.data ?? []).map((product) =>
    toCatalogProduct(product, body?.included),
  );
}

// Re-price a bundle for the current selections; also returns per-option
// prices so the configurator can show live component pricing.
export async function configureBundle(
  ctx: EpContext,
  productId: string,
  selections: BundleSelections,
): Promise<{
  price?: string;
  originalPrice?: string;
  optionPrices: Record<string, { price?: string; originalPrice?: string }>;
}> {
  const res = await configureByContextProduct({
    client: epClient(ctx),
    path: { product_id: productId },
    body: { data: { selected_options: selections } } as never,
    throwOnError: true,
  });
  const product = (res.data as { data?: Product })?.data;
  const optionPrices: Record<
    string,
    { price?: string; originalPrice?: string }
  > = {};
  const componentProducts = product?.meta?.component_products as
    | Record<
        string,
        {
          display_price?: {
            without_tax?: { formatted?: string };
            with_tax?: { formatted?: string };
          };
          original_display_price?: {
            without_tax?: { formatted?: string };
            with_tax?: { formatted?: string };
          };
        }
      >
    | undefined;
  if (componentProducts) {
    for (const [id, data] of Object.entries(componentProducts)) {
      optionPrices[id] = {
        price:
          data.display_price?.without_tax?.formatted ??
          data.display_price?.with_tax?.formatted,
        originalPrice:
          data.original_display_price?.without_tax?.formatted ??
          data.original_display_price?.with_tax?.formatted,
      };
    }
  }
  return { ...displayPrice(product?.meta), optionPrices };
}

export type AccountAddress = {
  id: string;
  first_name?: string;
  last_name?: string;
  line_1?: string;
  line_2?: string;
  city?: string;
  postcode?: string;
  county?: string;
  country?: string;
  phone_number?: string;
};

export async function listAccountAddresses(
  ctx: EpContext,
  accountId: string,
): Promise<AccountAddress[]> {
  const res = await getV2AccountAddresses({
    client: epClient(ctx),
    path: { accountID: accountId },
  });
  return ((res.data as { data?: AccountAddress[] })?.data ?? []).map(
    (address) => ({ ...address }),
  );
}

// Checkout the impersonated cart against the selected account. Payment is a
// manual-gateway authorize (purchase order style), matching how CSR-placed
// orders are settled offline.
export async function checkoutCartForAccount(
  ctx: EpContext,
  options: {
    cartId: string;
    accountId: string;
    memberEmail: string;
    memberName: string;
    address: AccountAddress;
    purchaseOrderNumber?: string;
  },
): Promise<{ orderId: string }> {
  const { cartId, accountId, memberEmail, memberName, address } = options;
  const client = epClient(ctx);
  const checkoutAddress = {
    first_name: address.first_name ?? memberName.split(" ")[0] ?? "—",
    last_name: address.last_name ?? memberName.split(" ").slice(1).join(" ") ?? "—",
    line_1: address.line_1 ?? "",
    line_2: address.line_2,
    city: address.city ?? "",
    postcode: address.postcode ?? "",
    county: address.county ?? "",
    country: address.country ?? "",
  };

  const res = await checkoutApi({
    client,
    path: { cartID: cartId },
    body: {
      data: {
        account: { id: accountId },
        contact: { name: memberName || memberEmail, email: memberEmail },
        billing_address: checkoutAddress,
        shipping_address: checkoutAddress,
      },
    } as never,
    throwOnError: true,
  });
  const orderId = (res.data as { data?: { id?: string } })?.data?.id;
  if (!orderId) throw new Error("Checkout returned no order id.");

  await paymentSetup({
    client,
    path: { orderID: orderId },
    body: {
      data: {
        gateway: "manual",
        method: "authorize",
        ...(options.purchaseOrderNumber
          ? { reference: options.purchaseOrderNumber }
          : {}),
      },
    } as never,
    throwOnError: true,
  });

  return { orderId };
}
