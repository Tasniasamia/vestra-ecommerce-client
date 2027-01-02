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
  updated_at: string;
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
  permissions: EmployeePermission[];
  employee?: HrmEmployeeRecord | null;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
  referral_code?: string;
}

export interface RegisterResponseData {
  email: string;
  requiresVerification: boolean;
  expiresInMinutes: number;
  resendCooldownSeconds: number;
  referral_applied?: boolean;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  reason: OtpReason;
}

export interface VerifyOtpResponseData extends Partial<AuthSession> {
  email: string;
  reason: OtpReason;
  verified: boolean;
  requiresVerification?: boolean;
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
  permissions: EmployeePermission[];
  employee?: HrmEmployeeRecord | null;
}

export interface ListUsersParams {
  role?: UserRole;
  search?: string;
  is_verified?: boolean;
  is_active?: boolean;
  sort_by?: string;
  sort_dir?: "asc" | "desc";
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
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  /** Legacy lifecycle values kept for older records returned by the API. */
  | "placed"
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
  assigned_salesman_employee_id?: string | null;
  assigned_at?: string | null;
  assigned_by_user_id?: string | null;
  confirmed_by_employee_id?: string | null;
  confirmed_by_user_id?: string | null;
  confirmed_at?: string | null;
  assigned_salesman_name?: string | null;
  assigned_salesman_email?: string | null;
  assigned_salesman_user_id?: string | null;
  confirmed_by_name?: string | null;
  confirmed_by_email?: string | null;
  confirmed_by_user_name?: string | null;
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
  user_id?: string;
  salesman_id?: string;
  unassigned?: boolean;
  include_items?: boolean;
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

export interface OrderStatusHistoryRecord {
  id: number;
  order_id: number;
  from_status: string | null;
  to_status: string;
  changed_by_user_id: string | null;
  changed_by_employee_id: string | null;
  note: string;
  created_at: string;
}

export interface OrderAssignmentHistoryRecord {
  id: number;
  order_id: number;
  from_salesman_employee_id: string | null;
  to_salesman_employee_id: string | null;
  assigned_by_user_id: string | null;
  note: string;
  created_at: string;
  from_salesman_name?: string | null;
  to_salesman_name?: string | null;
}

export interface OrderDetailResponseData {
  order: OrderRecord;
  status_history: OrderStatusHistoryRecord[];
  assignment_history: OrderAssignmentHistoryRecord[];
}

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

export interface RevenueMonthPoint {
  month: number;
  label: string;
  revenue: number;
}

export interface RevenueOverviewData {
  years: number[];
  year: number;
  months: RevenueMonthPoint[];
  total: number;
  currency: string;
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
/* ==========================================================================
   HRM — Human Resource Management
   ========================================================================== */

export type HrmModuleKey =
  | "products"
  | "categories"
  | "looks"
  | "orders"
  | "payment_methods"
  | "pages"
  | "site_settings"
  | "faqs"
  | "contacts"
  | "hrm"
  | "hrm_dashboard"
  | "hrm_employees"
  | "hrm_schedules"
  | "hrm_attendance"
  | "hrm_leave"
  | "hrm_shift_exchange"
  | "hrm_payroll"
  | "hrm_payments"
  | "hrm_performance"
  | "hrm_activity"
  | "salesman";

export type HrmAction = "view" | "create" | "update" | "delete";

export interface EmployeePermission {
  module_key: HrmModuleKey;
  can_view: boolean;
  can_create: boolean;
  can_update: boolean;
  can_delete: boolean;
}

export type HrmEmploymentType = "full_time" | "part_time";

export type HrmEmployeeStatus = "active" | "on_leave" | "terminated";

export interface HrmWorkDaysConfig {
  /** 0 = Sunday ... 6 = Saturday. Null = no weekly pattern configured (legacy). */
  working_days: number[] | null;
  /** 0 = Sunday ... 6 = Saturday. Up to 2 configured weekend days. */
  weekend_days?: number[] | null;
}

/** Effective shift resolved from assigned shift + per-employee overrides. */
export interface HrmEffectiveShift {
  shiftId: string | null;
  shiftName: string | null;
  startTime: string | null;
  endTime: string | null;
  crossesMidnight: boolean;
  breakMinutes: number;
  breakOverridden: boolean;
  timeOverridden: boolean;
  graceLateMinutes: number;
  graceEarlyMinutes: number;
  dailyWorkingMinutes: number | null;
  source: "employee_override" | "assigned_shift" | "custom" | "none";
}

export interface HrmWorkConfig {
  employment_type: HrmEmploymentType | string;
  working_days: number[] | null;
  weekend_days?: number[] | null;
  effective_shift: HrmEffectiveShift;
}

export interface HrmEmployeeRecord {
  id: string;
  user_id: string;
  employee_code: string | null;
  department: string | null;
  designation: string | null;
  salary: string | number | null;
  salary_currency?: string | null;
  joined_at: string | null;
  status: HrmEmployeeStatus;
  termination_date: string | null;
  manager_id?: string | null;
  employment_type: HrmEmploymentType;
  assigned_shift_id?: string | null;
  working_days?: number[] | null;
  weekend_days?: number[] | null;
  schedule_start_time?: string | null;
  schedule_end_time?: string | null;
  schedule_break_minutes?: number | null;
  schedule_crosses_midnight?: boolean | null;
  schedule_custom_enabled?: boolean | null;
  work_location: string | null;
  present_address?: string | null;
  is_salesman?: boolean;
  salesman_referral_code?: string | null;
  salesman_assigned_at?: string | null;
  salesman_assigned_by?: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface HrmDepartment {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  employee_count?: number;
}

export interface HrmEmployeeRow extends HrmEmployeeRecord {
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  user_is_active: boolean;
  user_is_verified: boolean;
  user_last_login_at: string | null;
  manager_name?: string | null;
  assigned_shift_name?: string | null;
  assigned_shift_start_time?: string | null;
  assigned_shift_end_time?: string | null;
  assigned_shift_break_minutes?: number | null;
  assigned_shift_crosses_midnight?: boolean | null;
}

export interface HrmEmployeeDetail extends HrmEmployeeRow {
  user_role?: UserRole;
  user_created_at?: string;
}

export interface SalaryRevision {
  id: string;
  employee_id: string;
  effective_from: string;
  basic_salary: string | number;
  house_rent_allowance: string | number;
  medical_allowance: string | number;
  transport_allowance: string | number;
  other_allowances: string | number;
  currency: string;
  change_type: "initial" | "increment" | "decrement" | "promotion" | "adjustment" | "correction";
  designation: string | null;
  department: string | null;
  reason: string | null;
  created_by: string | null;
  created_at: string;
  updated_at?: string;
}

export interface HrmEmployeeDetailResponse {
  employee: HrmEmployeeDetail;
  salary_history: SalaryRevision[];
  permissions: EmployeePermission[];
  work_config?: HrmWorkConfig;
  unchanged?: boolean;
  message?: string;
}

export interface SalaryHistoryFilters {
  from?: string;
  to?: string;
  change_type?:
    | "initial"
    | "increment"
    | "decrement"
    | "promotion"
    | "adjustment"
    | "correction";
  department?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedSalaryHistoryData {
  salary_history: SalaryRevision[];
  pagination: PaginationMeta;
}

export interface HrmEmployeeDirectoryItem {
  id: string;
  user_id: string;
  employee_code: string | null;
  full_name: string;
  email: string;
  department: string | null;
  designation: string | null;
  status: HrmEmployeeStatus;
  joined_at: string | null;
  termination_date: string | null;
}

export interface ListEmployeesParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: HrmEmployeeStatus | "";
  department?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc";
}

export interface PaginatedEmployeesData {
  employees: HrmEmployeeRow[];
  pagination: PaginationMeta;
}

export interface CreateEmployeePayload {
  user_id?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  password?: string;
  employee_code?: string;
  department?: string;
  designation?: string;
  salary?: number;
  basic_salary?: number;
  house_rent_allowance?: number;
  medical_allowance?: number;
  transport_allowance?: number;
  other_allowances?: number;
  currency?: string;
  joined_at?: string;
  status?: HrmEmployeeStatus;
  employment_type?: HrmEmploymentType;
  work_location?: string;
  present_address?: string;
  assigned_shift_id?: string | null;
  working_days?: number[] | null;
  weekend_days?: number[] | null;
  schedule_start_time?: string | null;
  schedule_end_time?: string | null;
  schedule_break_minutes?: number | null;
  schedule_crosses_midnight?: boolean | null;
  schedule_custom_enabled?: boolean;
}

export interface UpdateEmployeePayload {
  employee_code?: string | null;
  department?: string | null;
  designation?: string | null;
  joined_at?: string;
  status?: HrmEmployeeStatus;
  termination_date?: string | null;
  employment_type?: HrmEmploymentType;
  work_location?: string | null;
  present_address?: string | null;
  assigned_shift_id?: string | null;
  working_days?: number[] | null;
  weekend_days?: number[] | null;
  schedule_start_time?: string | null;
  schedule_end_time?: string | null;
  schedule_break_minutes?: number | null;
  schedule_crosses_midnight?: boolean | null;
  schedule_custom_enabled?: boolean;
}

export interface SalaryRevisionPayload {
  effective_from: string;
  basic_salary: number;
  house_rent_allowance?: number;
  medical_allowance?: number;
  transport_allowance?: number;
  other_allowances?: number;
  currency?: string;
  change_type: "increment" | "decrement" | "promotion" | "adjustment" | "correction";
  designation?: string;
  department?: string;
  reason?: string;
}

export interface ReplacePermissionsPayload {
  permissions: EmployeePermission[];
}

/* -------------------------------- Shifts -------------------------------- */

export interface HrmShift {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  crosses_midnight: boolean;
  break_minutes: number;
  grace_late_minutes: number;
  grace_early_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateShiftPayload {
  name: string;
  start_time: string;
  end_time: string;
  crosses_midnight?: boolean;
  break_minutes?: number;
  grace_late_minutes?: number;
  grace_early_minutes?: number;
  is_active?: boolean;
}

export type HrmScheduleStatus =
  | "assigned"
  | "worked"
  | "attempt"
  | "absent"
  | "completed"
  | "cancelled"
  | "swapped";

export interface HrmSchedule {
  id: string;
  employee_id: string;
  shift_id: string | null;
  work_date: string;
  scheduled_start: string;
  scheduled_end: string;
  status: HrmScheduleStatus;
  source_schedule_id: string | null;
  shift_exchange_request_id: string | null;
  /** Stored break/crosses snapshot (nullable on legacy rows). */
  break_minutes: number | null;
  crosses_midnight: boolean | null;
  created_at: string;
  updated_at: string;
  employee_name: string;
  employee_code: string | null;
  employee_department?: string | null;
  employee_user_id: string;
  employee_employment_type?: string | null;
  shift_name: string;
  shift_start_time: string | null;
  shift_end_time: string | null;
  shift_crosses_midnight?: boolean;
  shift_break_minutes?: number;
  grace_late_minutes: number;
  grace_early_minutes: number;
  notes?: string | null;
  is_derived?: boolean;
  source?: "explicit" | "exchange" | "weekly_pattern" | string;
}

export interface HrmResolvedSchedule {
  scheduleId: string | null;
  shiftId: string | null;
  workDate: string;
  scheduledStart: string;
  scheduledEnd: string;
  shiftName: string;
  breakMinutes: number;
  graceLateMinutes: number;
  graceEarlyMinutes: number;
  status: HrmScheduleStatus;
  source: "exchange" | "explicit" | "weekly_pattern";
  crossesMidnight: boolean;
  employmentType?: string;
  shiftExchangeRequestId?: string | null;
}

export interface MySchedulesData {
  from: string;
  to: string;
  schedules: HrmSchedule[];
  pagination: PaginationMeta;
  work_config?: HrmWorkConfig;
}

export interface ListSchedulesParams {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
  employee_id?: string;
  status?: HrmScheduleStatus | "";
}

export interface CreateSchedulePayload {
  employee_id: string;
  shift_id: string;
  work_date: string;
}

export interface BulkSchedulePayload {
  employee_ids: string[];
  shift_id: string;
  work_dates: string[];
}

export interface BulkScheduleResult {
  created: number;
  skipped?: Array<{ employee_id: string; work_date: string; reason?: string }>;
}

/* ------------------------------ Attendance ------------------------------ */

export type HrmAttendanceStatus =
  | "present"
  | "late"
  | "early_leave"
  | "late_and_early"
  | "half_day"
  | "absent";

export interface HrmAttendanceRecord {
  id: string;
  employee_id: string;
  schedule_id: string | null;
  work_date: string;
  clock_in_at: string;
  clock_out_at: string | null;
  status: HrmAttendanceStatus;
  late_minutes: number;
  late_seconds: number;
  early_leave_minutes: number;
  early_leave_seconds: number;
  overtime_minutes: number;
  overtime_seconds: number;
  worked_minutes: number;
  worked_seconds: number;
  source: "self" | "admin";
  note: string | null;
  created_at: string;
  updated_at: string;
  employee_name: string;
  employee_code: string | null;
  shift_name: string | null;
}

export interface ListAttendanceParams {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
  employee_id?: string;
  status?: HrmAttendanceStatus | "";
}

export interface CreateAttendancePayload {
  employee_id: string;
  work_date: string;
  clock_in_at: string;
  clock_out_at?: string | null;
  status?: HrmAttendanceStatus;
  note?: string | null;
}

export interface UpdateAttendancePayload {
  clock_in_at?: string;
  clock_out_at?: string | null;
  status?: HrmAttendanceStatus;
  note?: string | null;
}

/* ------------------------------- Holidays ------------------------------- */

export interface HrmHoliday {
  id: string;
  holiday_date: string;
  name: string;
  is_paid: boolean;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface SpecialWorkingDay {
  id: string;
  work_date: string;
  name: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface MyHolidaysData {
  holidays: HrmHoliday[];
  special_working_days?: SpecialWorkingDay[];
}

/* --------------------------------- Leave -------------------------------- */

export interface HrmLeaveType {
  id: string;
  code: string;
  name: string;
  is_paid: boolean;
  annual_quota_days: string | number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LeaveBalanceRow {
  leave_type_id: string;
  code: string;
  name: string;
  is_paid: boolean;
  annual_quota_days: number;
  balance_days: number;
  pending_days: number;
  available_days: number;
}

export type HrmLeaveStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface HrmLeaveRequest {
  id: string;
  employee_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  total_days: string | number;
  is_partial_day?: boolean;
  partial_hours?: string | number | null;
  reason: string;
  attachment_url: string | null;
  status: HrmLeaveStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  decision_note: string | null;
  created_at: string;
  updated_at: string;
  employee_name: string;
  employee_code: string | null;
  employee_department?: string | null;
  employee_user_id: string;
  employee_email: string;
  leave_type_name: string;
  leave_type_code: string;
  is_paid: boolean;
  annual_quota_days: string | number;
  reviewer_name?: string | null;
}

export interface ListLeaveRequestsParams {
  page?: number;
  limit?: number;
  employee_id?: string;
  status?: HrmLeaveStatus | "";
  from?: string;
  to?: string;
  search?: string;
  department?: string;
}

export interface CreateLeaveRequestPayload {
  leave_type_id: string;
  start_date: string;
  end_date: string;
  is_partial_day?: boolean;
  partial_hours?: number | null;
  reason: string;
  attachment_url?: string | null;
}

export interface CreateAdminLeaveRequestPayload extends CreateLeaveRequestPayload {
  employee_id: string;
}

export interface AdjustLeaveBalancePayload {
  employee_id: string;
  leave_type_id: string;
  year: number;
  days: number;
  note: string;
}

export interface UpsertLeaveTypePayload {
  code?: string;
  name?: string;
  is_paid?: boolean;
  annual_quota_days?: number;
  is_active?: boolean;
}

/* ----------------------------- Shift exchange --------------------------- */

export type HrmShiftExchangeStatus =
  | "pending_target"
  | "pending_approval"
  | "approved"
  | "rejected"
  | "cancelled"
  | "expired";

export interface HrmShiftExchange {
  id: string;
  requester_employee_id: string;
  requester_schedule_id: string | null;
  target_employee_id: string;
  target_schedule_id: string | null;
  work_date: string;
  requester_shift_id: string | null;
  target_shift_id: string | null;
  requester_shift_name: string;
  target_shift_name: string;
  requester_employment_type: string;
  target_employment_type: string;
  requester_scheduled_start: string;
  requester_scheduled_end: string;
  target_scheduled_start: string;
  target_scheduled_end: string;
  requester_break_minutes: number;
  target_break_minutes: number;
  requester_crosses_midnight: boolean;
  target_crosses_midnight: boolean;
  status: HrmShiftExchangeStatus;
  requester_note: string | null;
  target_note: string | null;
  approver_note: string | null;
  target_responded_at: string | null;
  approver_id: string | null;
  approver_decided_at: string | null;
  created_at: string;
  updated_at: string;
  requester_name: string;
  requester_code: string | null;
  requester_user_id: string;
  target_name: string;
  target_code: string | null;
  target_user_id: string;
  target_email: string;
  /** Legacy aliases kept by the API for older rows. */
  requester_work_date: string;
  target_work_date: string;
}

export interface CreateShiftExchangePayload {
  work_date: string;
  target_employee_id: string;
  requester_note?: string;
}

export type ShiftExchangeCalendarReason =
  | "past"
  | "today"
  | "weekly_off"
  | "holiday"
  | "leave"
  | "existing_exchange"
  | "no_schedule";

export interface ShiftExchangeScheduleView {
  work_date: string;
  shift_id: string | null;
  shift_name: string;
  employment_type: string;
  employment_type_label: string;
  scheduled_start: string;
  scheduled_end: string;
  break_minutes: number;
  crosses_midnight: boolean;
  source: "exchange" | "explicit" | "weekly_pattern";
  schedule_id: string | null;
  status: HrmScheduleStatus;
}

export interface ShiftExchangeCalendarDay {
  date: string;
  selectable: boolean;
  reason: ShiftExchangeCalendarReason | null;
  schedule: ShiftExchangeScheduleView | null;
}

export interface ShiftExchangeCalendarData {
  today: string;
  from: string;
  to: string;
  work_config: {
    employment_type: string;
    employment_type_label: string;
    working_days: number[] | null;
    effective_shift: HrmEffectiveShift;
  };
  days: ShiftExchangeCalendarDay[];
}

export interface ShiftExchangeColleagueOption {
  employee_id: string;
  full_name: string;
  employee_code: string | null;
  department: string | null;
  designation: string | null;
  schedule: ShiftExchangeScheduleView;
}

export interface ShiftExchangeColleaguesData {
  work_date: string;
  requester_schedule: ShiftExchangeScheduleView;
  colleagues: ShiftExchangeColleagueOption[];
}

export interface ShiftExchangeColleagueDetailData {
  work_date: string;
  requester_schedule: ShiftExchangeScheduleView;
  employee: {
    id: string;
    full_name: string;
    employee_code: string | null;
    department: string | null;
    designation: string | null;
  };
  schedule: ShiftExchangeScheduleView;
}

export interface ShiftExchangeTokenPreview {
  request: HrmShiftExchange;
  token_context: {
    recipient_type: "target" | "approver";
    expires_at: string;
    request_status: HrmShiftExchangeStatus;
  };
}

/* -------------------------------- Payroll ------------------------------- */

export interface PayrollPolicy {
  id: string;
  version: number;
  effective_from: string;
  currency: string;
  late_grace_minutes: number;
  early_leave_grace_minutes: number;
  late_penalty_amount: string | number;
  early_leave_penalty_amount: string | number;
  late_free_occurrences: number;
  absence_penalty_multiplier: string | number;
  unpaid_leave_penalty_multiplier: string | number;
  overtime_multiplier: string | number;
  weekly_off_days: number[];
  standard_workday_minutes: number;
  net_pay_floor_zero: boolean;
  late_deduction_method: "per_minute" | "flat_per_occurrence";
  notes: string | null;
  created_at: string;
}

export interface CreatePayrollPolicyPayload {
  effective_from: string;
  currency?: string;
  late_grace_minutes?: number;
  early_leave_grace_minutes?: number;
  late_penalty_amount?: number;
  early_leave_penalty_amount?: number;
  late_free_occurrences?: number;
  absence_penalty_multiplier?: number;
  unpaid_leave_penalty_multiplier?: number;
  overtime_multiplier?: number;
  weekly_off_days?: number[];
  standard_workday_minutes?: number;
  net_pay_floor_zero?: boolean;
  late_deduction_method?: "per_minute" | "flat_per_occurrence";
  notes?: string | null;
}

export type PayrollRunStatus = "draft" | "calculated" | "approved" | "paid" | "cancelled";

export interface PayrollRun {
  id: string;
  period_year: number;
  period_month: number;
  period_start: string;
  period_end: string;
  pay_date: string;
  policy_version_id: string;
  status: PayrollRunStatus;
  currency: string;
  total_gross: string | number;
  total_deductions: string | number;
  total_net: string | number;
  notes: string | null;
  calculated_at: string | null;
  approved_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  policy_version?: number;
  item_count?: number | string;
}

export interface PayrollCalculationLateDeductionBreakdown {
  method?: "per_minute" | "flat_per_occurrence" | string;
  formula?: string;
  monthlyGross?: number;
  totalScheduledWorkingMinutes?: number;
  scheduledDailyMinutes?: number;
  standardWorkdays?: number;
  graceLateMinutes?: number;
  totalLateMinutes?: number;
  totalLateSeconds?: number;
  chargeableLateOccurrences?: number;
  chargeableLateMinutes?: number;
  chargeableLateSeconds?: number;
  lateFreeOccurrences?: number;
  latePenaltyAmount?: number;
  amount?: number;
}

export interface PayrollCalculationWorkSchedule {
  employmentType?: string | null;
  workingDays?: number[] | null;
  dailyWorkingMinutes?: number | null;
  dailyWorkingMinutesSource?: "employee_shift" | "policy_default" | string;
  shiftName?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  breakMinutes?: number | null;
  source?: string | null;
}

export interface PayrollCalculationBreakdown {
  periodStart?: string;
  periodEnd?: string;
  computedAt?: string;
  policy?: Record<string, unknown>;
  lateDeduction?: PayrollCalculationLateDeductionBreakdown;
  workSchedule?: PayrollCalculationWorkSchedule;
  salarySnapshot?: Record<string, unknown>;
  rates?: {
    dailyRate?: number;
    perMinuteRate?: number;
    overtimeMultiplier?: number;
    [key: string]: unknown;
  };
  counts?: Record<string, unknown>;
  amounts?: Record<string, unknown>;
  days?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface PayrollItem {
  id: string;
  payroll_run_id: string;
  employee_id: string;
  employee_code: string | null;
  employee_name: string;
  department: string | null;
  designation: string | null;
  joined_at: string | null;
  salary_revision_id: string | null;
  currency: string;
  basic_salary: string | number;
  allowances_total: string | number;
  gross_salary: string | number;
  prorated_gross: string | number;
  standard_workdays: number;
  eligible_workdays: number;
  scheduled_days: number;
  present_days: string | number;
  paid_leave_days: string | number;
  unpaid_leave_days: string | number;
  absent_days: string | number;
  half_days: string | number;
  holiday_days: number;
  weekly_off_days: number;
  unpaid_holiday_days: number;
  late_count: number;
  early_leave_count: number;
  total_late_minutes: number;
  total_early_minutes: number;
  overtime_minutes: number;
  overtime_pay: string | number;
  late_deduction: string | number;
  early_leave_deduction: string | number;
  absence_deduction: string | number;
  unpaid_leave_deduction: string | number;
  half_day_deduction: string | number;
  unpaid_holiday_deduction: string | number;
  adjustments_addition: string | number;
  adjustments_deduction: string | number;
  total_deductions: string | number;
  net_pay: string | number;
  calculation_breakdown: PayrollCalculationBreakdown | null;
  status: "draft" | "approved" | "paid" | "on_hold";
  created_at: string;
  updated_at: string;
  payout_id: string | null;
  payout_status: string | null;
  payout_provider: string | null;
  payout_payment_status?: string | null;
  payout_reference: string | null;
  payout_method: string | null;
  payout_destination_masked: string | null;
  payout_note: string | null;
  payout_paid_at: string | null;
  payout_created_at: string | null;
}

export interface EmployeePayslip extends PayrollItem {
  period_year: number;
  period_month: number;
  period_start: string;
  period_end: string;
  pay_date: string;
}

export interface PayrollAdjustment {
  id: string;
  payroll_run_id: string;
  employee_id: string;
  kind: "addition" | "deduction";
  label: string;
  amount: string | number;
  reason: string | null;
  idempotency_key: string | null;
  authorized_by: string | null;
  created_by: string | null;
  created_at: string;
}

export interface PayrollRunDetail {
  run: PayrollRun;
  policy: PayrollPolicy | null;
  items: PayrollItem[];
  adjustments: PayrollAdjustment[];
  payouts: PayrollPayout[];
}

export interface ListPayrollRunsParams {
  page?: number;
  limit?: number;
  year?: number;
  status?: PayrollRunStatus | "";
}

export interface CreatePayrollRunPayload {
  year: number;
  month: number;
  pay_date?: string;
  policy_version_id?: string;
  notes?: string | null;
}

export interface CreatePayrollAdjustmentPayload {
  employee_id: string;
  kind: "addition" | "deduction";
  label: string;
  amount: number;
  reason?: string;
  idempotency_key?: string;
}

/* -------------------------------- Payouts ------------------------------- */

export type PayoutProviderCode = "stripe" | "cash";
export type PayoutStatus = "pending" | "paid" | "failed" | "cancelled";
export type PayoutPaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "employee_confirmed";

export interface PayoutProviderInfo {
  code: PayoutProviderCode | string;
  displayName: string;
  description?: string;
  manual?: boolean;
  configured?: boolean;
  method?: "stripe_checkout" | "cash_confirmation" | string;
  gateway_verified?: boolean;
}

export interface PayrollPayout {
  id: string;
  payroll_item_id: string;
  payroll_run_id: string;
  employee_id: string;
  amount: string | number;
  currency: string;
  provider: PayoutProviderCode | string;
  status: PayoutStatus;
  idempotency_key: string;
  provider_reference: string | null;
  payment_method: string | null;
  payment_status: PayoutPaymentStatus | string;
  destination_masked: string | null;
  note: string | null;
  requested_by: string | null;
  approved_by: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  archived_at?: string | null;
  stripe_checkout_session_id?: string | null;
  stripe_payment_intent_id?: string | null;
  stripe_payment_status?: string | null;
  stripe_checkout_url?: string | null;
  transaction_reference?: string | null;
  failure_reason?: string | null;
  confirmed_at?: string | null;
  confirmed_by_user_id?: string | null;
  cancelled_at?: string | null;
  employee_name?: string;
  employee_code?: string | null;
  employee_user_id?: string;
  employee_email?: string;
  period_year?: number;
  period_month?: number;
  payroll_item_net_pay?: string | number;
}

export interface PayoutLedgerEntry {
  id?: string | number;
  entry_group?: string;
  payout_id?: string;
  account?: string;
  direction?: "D" | "C" | string;
  amount?: string | number;
  currency?: string;
  memo?: string | null;
  created_at?: string;
  [key: string]: unknown;
}

export interface PayoutDetail {
  payout: PayrollPayout;
  ledger: PayoutLedgerEntry[];
}

export interface ListPayoutsParams {
  page?: number;
  limit?: number;
  payroll_run_id?: string;
  employee_id?: string;
  status?: PayoutStatus | "";
  provider?: PayoutProviderCode | "";
  payment_status?: PayoutPaymentStatus | "";
}

export interface CreatePayoutPayload {
  payroll_item_id: string;
  provider: PayoutProviderCode;
  destination_masked?: string;
  note?: string;
  idempotency_key?: string;
}

export interface PayoutTokenPreview {
  payout: {
    id: string;
    amount: string | number;
    currency: string;
    provider: string;
    status: PayoutStatus | string;
    payment_status: PayoutPaymentStatus | string;
    payment_method: string | null;
    employee_name?: string;
    employee_email?: string;
    period_month: number;
    period_year: number;
    payroll_item_net_pay?: string | number;
    provider_reference?: string | null;
    transaction_reference?: string | null;
    note?: string | null;
    created_at?: string;
    paid_at?: string | null;
    confirmed_at?: string | null;
    cancelled_at?: string | null;
  };
  expires_at: string;
  token_context: {
    recipient_email: string;
    expires_at: string;
    can_confirm: boolean;
    can_cancel: boolean;
  };
  notice: string;
}

/* ------------------------- Performance & Activity ----------------------- */

export interface PerformanceRow {
  employee_id: string;
  employee_code: string | null;
  full_name: string;
  department: string | null;
  designation: string | null;
  status: string;
  attendance_records: number;
  scheduled_days: number;
  present_days: number;
  late_days: number;
  early_leave_days: number;
  late_and_early_days: number;
  half_days: number;
  absent_days: number;
  total_late_minutes: number;
  total_early_minutes: number;
  overtime_minutes: number;
  worked_minutes: number;
  approved_leave_days: number;
  score: number;
  rank: number;
  breakdown: {
    attendance_rate: number;
    punctuality_rate: number;
    overtime_score: number;
    weights: { attendance: number; punctuality: number; overtime: number };
  };
}

export interface PerformanceScoringWeights {
  attendance: number;
  punctuality: number;
  overtime: number;
}

export interface PerformanceScoringSettings {
  attendance_weight: number;
  punctuality_weight: number;
  overtime_weight: number;
  overtime_points_per_hour: number;
  updated_at?: string | null;
  updated_by?: string | null;
}

export interface PerformanceScoringInfo {
  weights: PerformanceScoringWeights;
  overtime_points_per_hour: number;
  updated_at?: string | null;
  formula?: string;
}

export interface PerformanceLeaderboard {
  period: { from: string; to: string };
  total_employees: number;
  average_score: number;
  scoring?: PerformanceScoringInfo;
  leaderboard: PerformanceRow[];
}

export interface EmployeePerformanceResult {
  period: { from: string; to: string };
  employee_id?: string;
  scoring?: Pick<PerformanceScoringInfo, "weights" | "overtime_points_per_hour">;
  performance: PerformanceRow | null;
}

export interface ActivitySession {
  id: string;
  user_id: string;
  employee_id: string | null;
  login_at: string;
  last_seen_at: string;
  last_active_at: string | null;
  active_seconds: number;
  logout_at: string | null;
  ended_reason: string | null;
  ip_address: string | null;
  user_agent: string | null;
  duration_seconds?: number;
  user_name?: string | null;
  user_email?: string | null;
  employee_name?: string | null;
  employee_code?: string | null;
}

export interface ActivitySessionSummary {
  total_sessions: number;
  total_session_seconds: number;
  total_active_seconds: number;
  today_sessions: number;
  today_session_seconds: number;
  today_active_seconds: number;
  open_sessions?: number;
  today_active_users?: number;
}

export interface HrmActivityData {
  logs: HrmAuditLog[];
  sessions: ActivitySession[];
  session_total: number;
  session_summary: ActivitySessionSummary;
  pagination: PaginationMeta;
}

export type MyActivityData = HrmActivityData;

export interface HrmAuditLog {
  id: number;
  actor_user_id: string | null;
  actor_employee_id: string | null;
  actor_name: string | null;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: unknown;
  new_values: unknown;
  metadata: unknown;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface HrmNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface HrmNotificationListData {
  notifications: HrmNotification[];
  unread_count: number;
}

export interface AdminHrmDashboard {
  date: string;
  employees: {
    total: number;
    active: number;
    on_leave: number;
    terminated: number;
    new_this_month: number;
  };
  attendance_today: {
    clocked_in: number;
    present_like: number;
    late: number;
    absent: number;
    half_day: number;
    open_clock_ins: number;
  };
  departments: Array<{ department: string; count: number }>;
  pending_leave_requests: number;
  pending_shift_exchanges: number;
  upcoming_holidays: HrmHoliday[];
  latest_payroll_runs: PayrollRun[];
  recent_activity: HrmAuditLog[];
  unread_notifications: number;
}

export interface EmployeeMonthlyAttendance {
  total_records: number;
  present_days: number;
  late_days: number;
  early_leave_days: number;
  half_days: number;
  absent_days: number;
  total_late_minutes: number;
  total_late_seconds?: number;
  overtime_minutes: number;
  worked_minutes: number;
  worked_seconds?: number;
}

export interface EmployeeDashboardPerformance {
  period: { from: string; to: string };
  rank: number;
  total_employees: number;
  score: number;
  breakdown: PerformanceRow["breakdown"];
  scoring: Pick<PerformanceScoringInfo, "weights" | "overtime_points_per_hour"> | null;
}

export interface EmployeeDashboard {
  date: string;
  fiscal_year: number;
  employee: HrmEmployeeDetail;
  work_config?: HrmWorkConfig;
  today_schedule?: HrmResolvedSchedule | null;
  today_is_working_day?: boolean | null;
  today_note?: string | null;
  month_period?: { from: string; to: string };
  monthly_attendance?: EmployeeMonthlyAttendance;
  performance?: EmployeeDashboardPerformance | null;
  salary_history?: SalaryRevision[];
  current_salary?: SalaryRevision | null;
  session_summary?: ActivitySessionSummary | null;
  today_attendance: HrmAttendanceRecord | null;
  upcoming_schedules: HrmSchedule[];
  recent_attendance: HrmAttendanceRecord[];
  leave_balances: LeaveBalanceRow[];
  pending_leave_requests: number;
  pending_shift_exchanges: number;
  latest_payslip: EmployeePayslip | null;
  latest_payslip_breakdown?: PayrollCalculationBreakdown | null;
  payslip_count: number;
  recent_activity: HrmAuditLog[];
  unread_notifications: number;
}

/* ==========================================================================
   Salesman Management
   ========================================================================== */

export type SalesmanAttributionMethod = "referral_link" | "assisted_registration";
export type SalesmanFollowupStatus = "pending" | "completed";

export interface SalesmanProfile {
  id: string;
  user_id: string;
  employee_code: string | null;
  department: string | null;
  designation: string | null;
  status: string;
  is_salesman: boolean;
  salesman_referral_code: string | null;
  salesman_assigned_at: string | null;
  salesman_assigned_by: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  user_is_active: boolean;
}

export interface SalesmanCandidate {
  id: string;
  user_id: string;
  employee_code: string | null;
  department: string | null;
  designation: string | null;
  status: string;
  is_salesman: boolean;
  salesman_referral_code: string | null;
  salesman_assigned_at: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  user_is_active: boolean;
  user_role: string;
}

export interface CustomerAttribution {
  id: number;
  customer_user_id: string;
  salesman_employee_id: string;
  attribution_method: SalesmanAttributionMethod;
  referral_code: string | null;
  created_by_user_id: string | null;
  attributed_at: string;
  verified_at: string | null;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string | null;
  customer_registered_at?: string;
  customer_is_verified?: boolean;
  salesman_name?: string;
  salesman_email?: string;
}

export interface SalesmanFollowup {
  id: number;
  salesman_employee_id: string;
  customer_user_id: string | null;
  order_id: number | null;
  note: string;
  follow_up_at: string;
  next_follow_up_at: string | null;
  status: SalesmanFollowupStatus;
  outcome: string | null;
  completed_at: string | null;
  completed_by_user_id: string | null;
  created_by_user_id: string | null;
  created_at: string;
  updated_at: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string | null;
  salesman_name?: string;
  is_overdue?: boolean;
}

export interface SalesmanPerformanceSettings {
  onboarding_weight: number;
  confirmation_weight: number;
  followup_weight: number;
  attendance_weight: number;
  onboarding_target: number;
  updated_by?: string | null;
  updated_at?: string | null;
}

export interface SalesmanOnboardedCustomer {
  customer_user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  attribution_method: SalesmanAttributionMethod;
  attributed_at: string;
  verified_at: string;
  registered_at: string;
}

export interface SalesmanOrderMetrics {
  assigned_orders: number;
  confirmed_orders: number;
  pending_orders: number;
  cancelled_orders: number;
  shipped_orders: number;
  delivered_orders: number;
  confirmed_from_queue: number;
  confirmation_rate: number;
}

export interface SalesmanFollowupMetrics {
  assigned_customers: number;
  total_in_period: number;
  completed: number;
  pending: number;
  overdue: number;
  completion_rate: number;
  last_follow_up_at: string | null;
  completed_all_time: number;
}

export interface SalesmanAttendanceMetrics {
  source: string;
  scheduled_days: number;
  present_days: number;
  late_days: number;
  early_leave_days: number;
  half_days: number;
  absent_days: number;
  approved_leave_days: number;
  worked_minutes: number;
  worked_hours: number;
  overtime_minutes: number;
  total_late_minutes: number;
  total_early_minutes: number;
  attendance_rate: number;
  punctuality_rate: number;
  compliance_rate: number;
  score: number;
}

export interface SalesmanScoringWeights {
  onboarding: number;
  confirmation: number;
  followup: number;
  attendance: number;
}

export interface SalesmanScoring {
  weights: SalesmanScoringWeights;
  configured_weights: SalesmanScoringWeights;
  onboarding_target: number;
  updated_at?: string | null;
  updated_by?: string | null;
  components?: {
    onboarding_score: number;
    confirmation_score: number;
    followup_score: number;
    attendance_score: number;
  };
  formula: string;
  definitions?: Record<string, string>;
}

export interface SalesmanMetrics {
  period: { from: string; to: string };
  onboarding: {
    new_customers: number;
    onboarded_customers: SalesmanOnboardedCustomer[];
    by_method: { referral_link: number; assisted_registration: number };
    total_attributed_customers: number;
    target: number;
    score: number;
  };
  orders: SalesmanOrderMetrics;
  followups: SalesmanFollowupMetrics;
  attendance: SalesmanAttendanceMetrics;
  scoring: SalesmanScoring;
  overall_score: number;
}

export interface SalesmanMeResponse {
  profile: SalesmanProfile;
  referral_code: string | null;
  referral_link_path: string | null;
}

export interface SalesmanDashboardData {
  profile: SalesmanProfile;
  referral_code: string | null;
  referral_link_path: string | null;
  period: { from: string; to: string };
  metrics: SalesmanMetrics;
  overall_score: number;
  order_status_counts: Record<string, number>;
  recent_followups: SalesmanFollowup[];
  recent_customers: CustomerAttribution[];
  recent_orders: AdminOrderRecord[];
}

export interface SalesmanPerformanceData extends SalesmanMetrics {
  salesman: {
    id: string;
    full_name: string;
    email: string;
    employee_code: string | null;
    referral_code: string | null;
  };
}

export interface SalesmanLeaderboardRow {
  rank?: number;
  salesman: {
    id: string;
    user_id?: string;
    full_name: string;
    email: string;
    employee_code: string | null;
    designation?: string | null;
    department?: string | null;
    status?: string;
    referral_code?: string | null;
  };
  overall_score: number;
  onboarding: { new_customers: number; target: number; score: number };
  orders: SalesmanOrderMetrics;
  followups: SalesmanFollowupMetrics;
  attendance: {
    scheduled_days: number;
    present_days: number;
    late_days: number;
    absent_days: number;
    attendance_rate: number;
    punctuality_rate: number;
    score: number;
  };
  scoring: SalesmanScoring;
}

export interface SalesmanLeaderboardData {
  period: { from: string; to: string };
  total_salesmen: number;
  average_score: number;
  scoring: {
    configured_weights: SalesmanScoringWeights;
    onboarding_target: number;
    updated_at?: string | null;
    formula: string;
  };
  leaderboard: SalesmanLeaderboardRow[];
}

export interface AdminSalesmanDetail extends SalesmanMetrics {
  salesman: SalesmanProfile;
  referral_link_path: string | null;
  recent_customers: CustomerAttribution[];
  recent_followups: SalesmanFollowup[];
}
