export type Department = "women" | "men" | "kids" | "unisex";
export type ProductSource = "own" | "wholesale" | "dropship";
export type ProductStatus = "Draft" | "Published" | "Archived";

export type OrderStatus =
  | "PendingPayment"
  | "Paid"
  | "Packing"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "ReturnRequested"
  | "Refunded"
  | "PartiallyRefunded";

export interface Category {
  id: number;
  slug: string;
  name: string;
  group: string;
  image: string;
}

export interface Variant {
  id: number;
  sku: string;
  size: string;
  colour: string;
  colourHex: string;
  priceCents: number; // GST inclusive
  compareAtCents: number | null;
  stock: number;
  weightGrams: number;
  active: boolean;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  brand: string;
  categoryId: number;
  categorySlug: string;
  department: Department;
  description: string;
  images: string[];
  attributes: Record<string, string | number | boolean>;
  countryOfOrigin: string;
  isNew: boolean;
  isBestSeller: boolean;
  isFestive: boolean;
  hygieneFinalSale: boolean;
  source: ProductSource;
  supplierId: number;
  status: ProductStatus;
  rating: number;
  reviewCount: number;
  createdAt: string;
  variants: Variant[];
}

export interface ProductFilters {
  q?: string;
  dept?: string;
  category?: string;
  group?: string;
  size?: string[];
  colour?: string[];
  min?: number;
  max?: number;
  sort?: "featured" | "newest" | "price-asc" | "price-desc" | "rating";
  festive?: boolean;
  sale?: boolean;
  isNew?: boolean;
  page?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  facets: { sizes: string[]; colours: { name: string; hex: string }[]; priceMin: number; priceMax: number };
}

export interface Address {
  line1: string;
  line2?: string;
  suburb: string;
  state: string;
  postcode: string;
  country: string;
}

export interface OrderLine {
  productId: number;
  variantId: number;
  productName: string;
  sku: string;
  size: string;
  colour: string;
  image: string;
  unitPriceCents: number;
  quantity: number;
  source: ProductSource;
  supplierName: string;
}

export interface OrderHistoryEntry {
  status: OrderStatus;
  at: string;
  by: string;
  note?: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerId: string | null;
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: Address;
  status: OrderStatus;
  lines: OrderLine[];
  subtotalCents: number;
  discountCents: number;
  discountCode: string | null;
  shippingCents: number;
  shippingMethod: string;
  totalCents: number;
  gstCents: number;
  refundedCents: number;
  trackingNumber: string | null;
  carrier: string | null;
  stripePaymentIntentId: string | null;
  placedAt: string;
  history: OrderHistoryEntry[];
}

export interface CartLine {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  image: string;
  size: string;
  colour: string;
  priceCents: number;
  quantity: number;
  maxQty: number;
  hygieneFinalSale: boolean;
}

export interface ShippingOption {
  code: string;
  name: string;
  cents: number;
  eta: string;
  description: string;
}

export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: ("Customer" | "Staff" | "SuperAdmin")[];
}

export interface Supplier {
  id: number;
  name: string;
  type: ProductSource;
  contactEmail: string;
  connector: string;
  markupPercent: number;
  lastSyncAt: string | null;
  active: boolean;
}

export interface Discount {
  id: number;
  code: string;
  type: "percent" | "fixed" | "free_shipping";
  value: number;
  minSubtotalCents: number;
  active: boolean;
  expiresAt: string | null;
  usageCount: number;
}
