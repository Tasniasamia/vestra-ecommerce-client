export type UserRole = "customer" | "employee" | "admin";

export type OtpReason = "registration" | "reset_password";

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[] | undefined>;
  details?: {
    retryAfterSeconds?: number;
    [key: string]: unknown;
  };
  data?: {
    email?: string;
    requiresVerification?: boolean;
    resendCooldownSeconds?: number;
    [key: string]: unknown;
  };
}

export interface SafeUser {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  country: string | null;
  role: UserRole;
  is_verified: boolean;
  two_factor_enabled: boolean;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface TokenTimers {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  accessTokenExpiresAt: string;
  refreshTokenExpiresIn: number;
  refreshTokenExpiresAt: string;
}

export interface AuthSession extends TokenTimers {
  user: SafeUser;
  permissions: unknown[];
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface RegisterResponseData {
  email: string;
  requiresVerification: boolean;
  expiresInMinutes: number;
  resendCooldownSeconds: number;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  reason: OtpReason;
}

export interface VerifyOtpResponseData {
  email: string;
  reason: OtpReason;
  verified: boolean;
  user?: SafeUser;
}

export interface ResendOtpPayload {
  email: string;
  reason: OtpReason;
}

export interface ResendOtpResponseData {
  email: string;
  reason: OtpReason;
  expiresInMinutes: number;
  resendCooldownSeconds: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponseData {
  email: string;
  resendCooldownSeconds: number;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  new_password: string;
}

export interface UpdatePasswordPayload {
  old_password: string;
  new_password: string;
}

export interface UpdateMePayload {
  full_name?: string;
  phone?: string | null;
  avatar_url?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  country?: string | null;
}

export interface MeResponseData {
  user: SafeUser;
  permissions: unknown[];
}

export interface ListUsersParams {
  role?: UserRole;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedUsersData {
  users: SafeUser[];
  pagination: PaginationMeta;
}

export interface UpdateMemberPayload {
  full_name?: string;
  phone?: string | null;
  avatar_url?: string | null;
  role?: UserRole;
  is_active?: boolean;
  is_verified?: boolean;
}

export type MediaType = "image" | "video" | "pdf" | "file";

export type MediaModelName =
  | "user"
  | "product"
  | "category"
  | "look"
  | "banner"
  | "page"
  | "payment_method"
  | (string & {});

export interface MediaRecord {
  id: number;
  image_id: string;
  public_url: string;
  secure_url: string;
  resource_type: string;
  format: string;
  type: MediaType;
  model_name: string;
  model_id: string | null;
  folder: string;
  size: number;
  width: number;
  height: number;
  original_name: string;
  created_at: string;
}

export interface UploadMediaResponseData {
  media: MediaRecord;
  keyed: Record<string, unknown>;
}

export interface UploadMultipleMediaResponseData {
  media: MediaRecord[];
}

export interface ListMediaParams {
  model_name?: string;
  model_id?: string | number;
  type?: MediaType;
  page?: number;
  limit?: number;
}

export interface PaginatedMediaData {
  media: MediaRecord[];
  pagination: PaginationMeta;
}

/* ---------------- i18n, Currency & Localized FAQs ---------------- */
export type LocalizedString = Record<string, string>;

export interface LanguageRecord {
  id: number;
  name: string;
  code: string;
  rtl: boolean;
  is_active: boolean;
  is_default: boolean;
  flag: string;
  created_at: string;
  updated_at: string;
}

export interface UpsertLanguagePayload {
  name: string;
  code: string;
  rtl?: boolean;
  is_active?: boolean;
  is_default?: boolean;
  flag?: string;
}

export type CurrencyStatus = "enable" | "disable";

export interface CurrencyRecord {
  id: number;
  code: string;
  name: string;
  symbol: string;
  rate_to_bdt: number;
  is_default: boolean;
  status: CurrencyStatus;
  created_at: string;
  updated_at: string;
}

export interface UpsertCurrencyPayload {
  code: string;
  name: string;
  symbol: string;
  rate_to_bdt: number;
  is_default?: boolean;
  status?: CurrencyStatus;
}

export interface TranslationRecord {
  id: number;
  key: string;
  values: LocalizedString;
  created_at: string;
  updated_at: string;
}

export type TranslationDict = Record<string, LocalizedString>;

export interface FaqRecord {
  id: number;
  question: LocalizedString;
  answer: LocalizedString;
  category: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpsertFaqPayload {
  question: LocalizedString;
  answer: LocalizedString;
  category?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface ListFaqParams {
  active_only?: boolean;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedFaqData {
  faqs: FaqRecord[];
  pagination: PaginationMeta;
}

/* ---------------- Payment Methods & Site Settings ---------------- */
export type EntityStatus = "enable" | "disable";

export interface PaymentMethodRecord {
  id: number;
  name: string;
  code: string;
  logo_url: string;
  logo_id: number | null;
  enable: boolean;
  credentials?: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface UpsertPaymentMethodPayload {
  name: string;
  code: string;
  logo_url?: string;
  logo_id?: number | null;
  enable?: boolean;
  credentials?: Record<string, string>;
}

export interface SocialMediaLink {
  name: string;
  link: string;
}

export interface SiteSettingsRecord {
  id: number;
  site_name: string;
  site_email: string;
  site_phone: string;
  site_logo: string;
  site_address: string;
  site_description: string;
  site_footer: string;
  client_side_url: string;
  server_side_url: string;
  social_media_link: SocialMediaLink[];
  sslCommerze_store_id?: string;
  sslCommerze_store_password?: string;
  sslCommerze_success_url?: string;
  sslCommerze_failed_url?: string;
  sslCommerze_cancel_url?: string;
  stripe_publishable_key?: string;
  stripe_secret_key?: string;
  stripe_success_url?: string;
  stripe_failed_url?: string;
  stripe_cancel_url?: string;
  stripe_webhook_secret?: string;
  created_at: string;
  updated_at: string;
}

/* ---------------- Categories ---------------- */
export interface CategoryRecord {
  id: number;
  slug: string;
  name: LocalizedString;
  title: LocalizedString;
  description: LocalizedString;
  image_url: string;
  image_id: number | null;
  status: EntityStatus;
  sort_order: number;
  product_count: number;
  total_product_count?: number;
  created_at: string;
  updated_at: string;
}

export interface UpsertCategoryPayload {
  slug: string;
  name: LocalizedString;
  title?: LocalizedString;
  description?: LocalizedString;
  image_url?: string;
  image_id?: number | null;
  status?: EntityStatus;
  sort_order?: number;
}

/* ---------------- Products & Hoodie Validation ---------------- */
export interface ProductImageItem {
  id: number;
  url: string;
}

export interface ProductVariant {
  id: string;
  size: string;
  color?: string;
  stock: number;
  price?: number;
  available: boolean;
}

export interface ProductDetailedInfo {
  badge?: string;
  fit_note?: string;
  accordion?: Array<{ title: string; body: string }>;
  hotspots?: Array<{ left: number; top: number; label: string; copy: string }>;
}

export interface HoodieValidationResult {
  valid: boolean;
  isSingleProduct: boolean | null;
  detectedProductType: string;
  confidence: number;
  requiresManualReview: boolean;
  provider: string;
  message: string;
}

export interface ProductRecord {
  id: number;
  slug: string;
  name: LocalizedString;
  title: LocalizedString;
  description: LocalizedString;
  detailed_info: ProductDetailedInfo;
  thumbnail_url: string;
  thumbnail_id: number | null;
  images: ProductImageItem[];
  price: number;
  discount_price: number | null;
  stock_quantity: number;
  /** Average star rating 0-5 from DB */
  rating: number;
  /** Number of reviews/ratings */
  reviews_count: number;
  category_id: number | null;
  category_slug?: string | null;
  category_name?: LocalizedString | null;
  category_status?: EntityStatus | null;
  product_type: string;
  subcategory: string;
  attributes: Record<string, string>;
  variants: ProductVariant[];
  status: EntityStatus;
  hoodie_validation: HoodieValidationResult | null;
  likes_count: number;
  comments_count: number;
  is_liked?: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpsertProductPayload {
  slug: string;
  name: LocalizedString;
  title?: LocalizedString;
  description?: LocalizedString;
  detailed_info?: ProductDetailedInfo;
  thumbnail_url?: string;
  thumbnail_id?: number | null;
  images?: ProductImageItem[];
  price: number;
  discount_price?: number | null;
  stock_quantity?: number;
  rating?: number;
  reviews_count?: number;
  category_id?: number | null;
  product_type: string;
  subcategory?: string;
  attributes?: Record<string, string>;
  variants?: ProductVariant[];
  status?: EntityStatus;
  hoodie_validation?: HoodieValidationResult | null;
}

export interface ListProductsParams {
  category_id?: number;
  category?: string;
  type?: string;
  subcategory?: string;
  search?: string;
  page?: number;
  limit?: number;
  /** Backend query-builder sort field (created_at, price, …) */
  sort_by?: string;
  sort_dir?: "asc" | "desc";
  min_price?: number;
  max_price?: number;
  /** Exact star bucket 1-5 */
  rating?: number;
}

export interface PaginatedProductsData {
  products: ProductRecord[];
  pagination: PaginationMeta;
}

/* ---------------- Looks ---------------- */
export interface PopulatedLookProduct {
  id: number;
  slug: string;
  name: LocalizedString;
  title: LocalizedString;
  description: LocalizedString;
  thumbnail_url: string;
  images: ProductImageItem[];
  price: number;
  discount_price: number | null;
  stock_quantity: number;
  product_type: string;
  subcategory: string;
  variants: ProductVariant[];
  status: EntityStatus;
  pin_left: number;
  pin_top: number;
  sort_order: number;
}

export interface LookRecord {
  id: number;
  name: LocalizedString;
  title: LocalizedString;
  image_url: string;
  image_id: number | null;
  status: EntityStatus;
  sort_order: number;
  products: PopulatedLookProduct[];
  created_at: string;
  updated_at: string;
}

export interface UpsertLookPayload {
  name: LocalizedString;
  title?: LocalizedString;
  image_url: string;
  image_id?: number | null;
  products?: Array<{ product_id: number; pin_left?: number; pin_top?: number; sort_order?: number }>;
  product_ids?: number[];
  status?: EntityStatus;
  sort_order?: number;
}

/* ---------------- Likes & Comments ---------------- */
export interface ProductLikeStatus {
  likesCount: number;
  isLiked: boolean;
}

export interface ProductCommentRecord {
  id: number;
  product_id: number;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    role: string;
  };
}

export interface PaginatedCommentsData {
  comments: ProductCommentRecord[];
  pagination: PaginationMeta;
}

/* ---------------- Image Standards & AI Image Compliance ---------------- */
export type BackgroundRequirement = "clean_neutral" | "white" | "studio" | "any";

export interface ReferenceImageItem {
  media_id?: number | null;
  url: string;
  label?: string;
}

export interface ImageStandardRecord {
  id: number;
  name: string;
  description: string;
  category_id: number | null;
  category_slug?: string | null;
  product_type: string;
  version: number;
  is_active: boolean;
  required_product_count: number;
  allowed_angles: string[];
  allow_human_model: boolean;
  background_requirement: BackgroundRequirement;
  require_full_visibility: boolean;
  aspect_ratio: string;
  aspect_ratio_tolerance: number;
  min_width: number;
  min_height: number;
  allowed_objects: string[];
  forbidden_objects: string[];
  custom_rules: string[];
  mandatory_rules: string[];
  reference_images: ReferenceImageItem[];
  min_confidence: number;
  created_at: string;
  updated_at: string;
}

export interface UpsertImageStandardPayload {
  name: string;
  description?: string;
  category_id?: number | null;
  product_type: string;
  is_active?: boolean;
  required_product_count?: number;
  allowed_angles?: string[];
  allow_human_model?: boolean;
  background_requirement?: BackgroundRequirement;
  require_full_visibility?: boolean;
  aspect_ratio?: string;
  aspect_ratio_tolerance?: number;
  min_width?: number;
  min_height?: number;
  allowed_objects?: string[];
  forbidden_objects?: string[];
  custom_rules?: string[];
  mandatory_rules?: string[];
  reference_images?: ReferenceImageItem[];
  min_confidence?: number;
}

export type InspectionStatus =
  | "pending"
  | "analyzing"
  | "approved"
  | "rejected"
  | "manual_review"
  | "correction_in_progress"
  | "corrected_awaiting_approval";

export interface FailedRuleItem {
  rule: string;
  reason: string;
  severity: "high" | "medium" | "low";
}

export interface InspectionChecks {
  isCorrectProduct: boolean | null;
  isSingleProduct: boolean | null;
  detectedProductCount: number | null;
  productFullyVisible: boolean | null;
  angleAcceptable: boolean | null;
  detectedAngle: string | null;
  hasHumanModel: boolean | null;
  backgroundSuitable: boolean | null;
  hasUnrelatedObjects: boolean | null;
  unrelatedObjects: string[];
  aspectRatioValid: boolean | null;
  resolutionValid: boolean | null;
  width?: number | null;
  height?: number | null;
}

export interface ReinspectionSummary {
  status: "approved" | "rejected" | "manual_review";
  detectedProductType: string;
  confidence: number;
  provider: string;
  model: string;
  checks: InspectionChecks;
  failedRules: FailedRuleItem[];
  suggestions: string[];
  message: string;
}

export interface ImageCorrectionRecord {
  id: number;
  inspection_id: number;
  attempt_number: number;
  source_media_id: number | null;
  source_image_url: string;
  corrected_media_id: number | null;
  corrected_image_url: string;
  instruction_prompt: string;
  provider: string;
  model: string;
  status: "processing" | "completed" | "failed";
  error_message: string;
  reinspection_result: ReinspectionSummary | null;
  created_at: string;
}

export interface ImageInspectionRecord {
  id: number;
  product_id: number | null;
  image_role: "thumbnail" | "gallery";
  product_type: string;
  original_media_id: number | null;
  original_image_url: string;
  active_media_id: number | null;
  active_image_url: string;
  standard_id: number | null;
  standard_version: number | null;
  standard_name?: string | null;
  status: InspectionStatus;
  provider: string;
  model: string;
  detected_product_type: string;
  confidence: number;
  checks: InspectionChecks;
  failed_rules: FailedRuleItem[];
  suggestions: string[];
  message: string;
  reviewed_by: string | null;
  review_decision: "approved" | "rejected" | "overridden" | null;
  review_note: string;
  reviewed_at: string | null;
  corrections: ImageCorrectionRecord[];
  created_at: string;
  updated_at: string;
}

export interface InspectImagePayload {
  media_id?: number | null;
  image_url?: string;
  product_id?: number | null;
  product_type: string;
  category_id?: number | null;
  standard_id?: number | null;
  image_role?: "thumbnail" | "gallery";
}

/* ---------------- Virtual Try-On ---------------- */
export type TryOnModelPreference = "male" | "female" | "any";

export type TryOnGenerationStatus =
  | "generating"
  | "generated"
  | "inspection_pending"
  | "inspection_approved"
  | "inspection_rejected"
  | "awaiting_admin_approval"
  | "approved"
  | "rejected"
  | "failed";

export interface VirtualTryOnRecord {
  id: number;
  product_id: number | null;
  source_media_id: number | null;
  source_image_url: string;
  source_inspection_id: number | null;
  generated_media_id: number | null;
  generated_image_url: string;
  generated_inspection_id: number | null;
  product_type: string;
  category_id: number | null;
  model_preference: TryOnModelPreference;
  generation_strategy: string;
  provider: string;
  model: string;
  prompt_summary: string;
  status: TryOnGenerationStatus;
  error_message: string;
  reviewed_by: string | null;
  review_note: string;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StartGenerationPayload {
  product_id?: number | null;
  source_media_id?: number | null;
  source_image_url: string;
  product_type: string;
  category_id?: number | null;
  model_preference: TryOnModelPreference;
}

export interface GenerationResponse {
  generation: VirtualTryOnRecord;
  generated_image_url: string;
  generated_media_id: number;
}

export interface ListGenerationsParams {
  product_id?: number;
  status?: TryOnGenerationStatus;
  limit?: number;
}


/* ---------------- Cart & Orders ---------------- */
export interface CartItemRecord {
  id: number;
  cart_id: number;
  product_id: number;
  variant_id: string;
  size: string;
  color: string;
  quantity: number;
  unit_price: number;
  product_slug?: string;
  product_name?: LocalizedString;
  product_thumbnail?: string;
  product_status?: string;
  stock_quantity?: number;
  created_at: string;
  updated_at: string;
}

export interface CartRecord {
  id: number;
  user_id: string;
  items: CartItemRecord[];
  subtotal: number;
  item_count: number;
  created_at: string;
  updated_at: string;
}

export interface AddCartItemPayload {
  product_id: number;
  quantity?: number;
  variant_id?: string;
  size?: string;
  color?: string;
}

export type OrderStatus =
  | "placed"
  | "shipped"
  | "delivered"
  | "cancelled"
  /** Legacy lifecycle values kept for older records returned by the API. */
  | "pending"
  | "awaiting_payment"
  | "paid"
  | "failed"
  | "completed";

export type OrderPaymentStatus =
  | "pending"
  | "success"
  | "failed"
  | "cancelled"
  /** Alias accepted from the API/URLs. */
  | "cancel";

export interface OrderItemRecord {
  id: number;
  order_id: number;
  product_id: number;
  product_slug: string;
  product_name: LocalizedString;
  thumbnail_url: string;
  variant_id: string;
  size: string;
  color: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface OrderRecord {
  id: number;
  order_number: string;
  user_id: string;
  status: OrderStatus;
  payment_status: OrderPaymentStatus;
  payment_method_code: string;
  payment_method_id: number | null;
  currency: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_state: string;
  shipping_zip: string;
  shipping_country: string;
  notes: string;
  transaction_id: string | null;
  gateway_session_id: string | null;
  checkout_url: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItemRecord[];
}

export interface AdminOrderRecord extends OrderRecord {
  user_full_name?: string | null;
  user_email?: string | null;
  user_phone?: string | null;
  user_role?: string | null;
  item_count?: number;
}

export interface AdminOrderListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: OrderStatus | "";
  payment_status?: OrderPaymentStatus | "";
  payment_method?: string;
  from_date?: string;
  to_date?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc";
}

export interface PaginatedOrdersData {
  orders: AdminOrderRecord[];
  pagination: PaginationMeta;
}

export type AdminOrderActionStatus = "shipped" | "delivered" | "cancelled";

export interface CheckoutPayload {
  payment_method_id: number;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  shipping_address?: string;
  shipping_city?: string;
  shipping_state?: string;
  shipping_zip?: string;
  shipping_country?: string;
  notes?: string;
  shipping_fee?: number;
  currency?: string;
  /** Applied coupon code (optional) */
  coupon_code?: string;
}

/* ---------------- Payments ---------------- */
export type PaymentStatus = "pending" | "success" | "failed" | "cancelled" | "cancel";

/** Payment session returned by POST /orders/checkout and POST /payments/checkout. */
export interface PaymentCheckoutInfo {
  payment_id?: number;
  order_id?: number;
  order_number?: string;
  amount?: number;
  currency?: string;
  reason?: string;
  payment_method?: string;
  transaction_id?: string;
  checkout_url?: string | null;
  session_id?: string;
  status?: string;
  created_at?: string;
  /** Gateway code (stripe / sslcommerz / cod). */
  mode?: string;
  /** Gateway-hosted checkout URL to redirect the customer to. */
  redirect_url: string | null;
}

export interface CheckoutResponseData {
  order: OrderRecord;
  payment: PaymentCheckoutInfo;
}

export interface CreatePaymentCheckoutPayload {
  order_id?: number;
  order_number?: string;
  payment_method?: string;
}

export interface PaymentOrderInfo {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method_code?: string;
  total: number;
  currency: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
}

export interface PaymentUserInfo {
  id: string;
  full_name: string;
  email: string;
  role: string;
  phone: string | null;
}

export interface PaymentRecord {
  id: number;
  order_id: number;
  user_id: string;
  amount: number;
  currency: string;
  reason: string;
  payment_method: string;
  status: PaymentStatus;
  transaction_id: string;
  gateway_session_id: string;
  checkout_url: string;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  order: PaymentOrderInfo | null;
  user_info?: PaymentUserInfo | null;
}

export interface AdminPaymentListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: PaymentStatus | "";
  payment_method?: string;
  from_date?: string;
  to_date?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc";
}

/** Aggregate block returned alongside the payment list (`data.summary`). */
export interface PaymentAggregateSummary {
  total_income?: number;
  totalIncome?: number;
  income?: number;
  total_received?: number;
  totalReceived?: number;
  received?: number;
  paid_amount?: number;
  account_receivable?: number;
  accountReceivable?: number;
  receivable?: number;
  pending_amount?: number;
  failed_amount?: number;
  cancelled_amount?: number;
  total_payments?: number;
  success_count?: number;
  pending_count?: number;
  failed_count?: number;
  cancelled_count?: number;
  currency?: string;
  [key: string]: unknown;
}

export interface PaginatedPaymentsData {
  payments: PaymentRecord[];
  pagination: PaginationMeta;
  summary?: PaymentAggregateSummary | null;
}

/* ---------------- Coupons ---------------- */
export type CouponDiscountType = "flat" | "percentage";

export interface CouponRecord {
  id: number;
  code: string;
  name: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  enable: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpsertCouponPayload {
  code: string;
  name?: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  min_order_amount?: number;
  max_discount?: number | null;
  usage_limit?: number | null;
  starts_at?: string | null;
  ends_at?: string | null;
  enable?: boolean;
}