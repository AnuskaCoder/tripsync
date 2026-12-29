// TripSync Shared Types
// Generated from backend OpenAPI spec (run: ./mvnw spring-boot:run then fetch from /api/v3/api-docs)

// ============================================
// COMMON TYPES
// ============================================

export type UUID = string;
export type ISODateTime = string;
export type ISODate = string;
export type ISOTime = string;
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface PaginatedResponse<T> {
  content: T[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    sort: { sorted: boolean; unsorted: boolean; empty: boolean };
  };
  totalElements: number;
  totalPages: number;
  last: boolean;
  first: boolean;
  size: number;
  number: number;
  empty: boolean;
}

export type PageResponse<T> = PaginatedResponse<T>;

export interface ApiError {
  timestamp: ISODateTime;
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
}

// ============================================
// AUTH TYPES
// ============================================

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export type RegisterData = RegisterRequest;
export type LoginData = LoginRequest;

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

// ============================================
// USER TYPES
// ============================================

export interface User {
  id: UUID;
  email: string;
  fullName: string;
  avatarUrl?: string;
  phone?: string;
  upiId?: string;
  locale: string;
  timezone: string;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt?: ISODateTime;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface UserProfileUpdate {
  fullName?: string;
  phone?: string;
  upiId?: string;
  avatarUrl?: string;
  locale?: string;
  timezone?: string;
}

// ============================================
// TRIP TYPES
// ============================================

export type TripStatus = 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED' | 'CANCELLED';
export type ParticipantRole = 'CREATOR' | 'ORGANIZER' | 'FAMILY_REP' | 'INDIVIDUAL' | 'VIEWER';

export interface Trip {
  id: UUID;
  creatorId: UUID;
  title: string;
  description?: string;
  destination: string;
  startDate: ISODate;
  endDate: ISODate;
  currency: CurrencyCode;
  estimatedBudgetMinor?: number;
  status: TripStatus;
  coverImageUrl?: string;
  timezone: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  archivedAt?: ISODateTime;
}

export interface TripCreateRequest {
  title: string;
  description?: string;
  destination: string;
  startDate: ISODate;
  endDate: ISODate;
  currency?: CurrencyCode;
  estimatedBudgetMinor?: number;
  timezone?: string;
}

export interface TripUpdateRequest {
  title?: string;
  description?: string;
  destination?: string;
  startDate?: ISODate;
  endDate?: ISODate;
  currency?: CurrencyCode;
  estimatedBudgetMinor?: number;
  status?: TripStatus;
  coverImageUrl?: string;
  timezone?: string;
}

export interface TripSummary {
  id: UUID;
  title: string;
  destination: string;
  startDate: ISODate;
  endDate: ISODate;
  currency: CurrencyCode;
  estimatedBudgetMinor?: number;
  description?: string;
  status: TripStatus;
  coverImageUrl?: string;
  participantCount: number;
  expenseCount: number;
  totalExpensesMinor: number;
}

export interface TripDashboardSummary {
  trip: TripSummary;
  totalExpensesMinor: number;
  estimatedBudgetMinor?: number;
  budgetUsedPercentage?: number;
  participantCount: number;
  familyCount: number;
  upcomingActivities: ItineraryActivity[];
  expenseCount?: number;
  recentExpenses: Expense[];
  balances: ParticipantBalance[];
}

// ============================================
// PARTICIPANT TYPES
// ============================================

export interface TripParticipant {
  id: UUID;
  tripId: UUID;
  userId: UUID;
  user: User;
  role: ParticipantRole;
  joinedAt: ISODateTime;
  leftAt?: ISODateTime;
  isActive: boolean;
  familyName?: string;
}

export interface ParticipantRoleUpdate {
  role: ParticipantRole;
}

export type ParticipantRoleUpdateRequest = ParticipantRoleUpdate;

export interface ParticipantInviteRequest {
  email: string;
  role?: ParticipantRole;
  familyId?: UUID;
}

// ============================================
// FAMILY TYPES
// ============================================

export interface Family {
  id: UUID;
  tripId: UUID;
  name: string;
  representativeId: UUID;
  representative?: User;
  memberCount: number;
  members: FamilyMember[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface FamilyCreateRequest {
  name: string;
  representativeId: UUID;
}

export interface FamilyUpdateRequest {
  name?: string;
  representativeId?: UUID;
}

export interface FamilyMember {
  id: UUID;
  familyId: UUID;
  userId: UUID;
  user: User;
  relation?: string;
  isAdult: boolean;
  createdAt: ISODateTime;
}

export interface FamilyMemberAddRequest {
  userId: UUID;
  relation?: string;
  isAdult?: boolean;
}

// ============================================
// INVITATION TYPES
// ============================================

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'REVOKED';

export interface TripInvitation {
  id: UUID;
  tripId: UUID;
  trip?: TripSummary;
  invitedBy: UUID;
  invitedByUser?: User;
  email: string;
  token: string;
  role: ParticipantRole;
  familyId?: UUID;
  family?: Family;
  status: InvitationStatus;
  expiresAt: ISODateTime;
  acceptedAt?: ISODateTime;
  createdAt: ISODateTime;
}

export interface InvitationAcceptRequest {
  fullName: string;
  password: string;
}

export interface InvitationCreateRequest {
  email: string;
  role?: ParticipantRole;
  familyId?: UUID;
}

// ============================================
// EXPENSE TYPES
// ============================================

export type ExpenseStatus = 'DRAFT' | 'CONFIRMED' | 'DISPUTED' | 'CANCELLED';
export type SplitMethod = 
  | 'EQUAL_INDIVIDUAL'
  | 'EQUAL_FAMILY'
  | 'CUSTOM_INDIVIDUAL'
  | 'CUSTOM_FAMILY'
  | 'PERCENTAGE'
  | 'WEIGHTED'
  | 'SELECTED_PARTICIPANTS'
  | 'FAMILY_SIZE'
  | 'MIXED';

export type BeneficiaryType = 'USER' | 'FAMILY';

export interface ExpenseCategory {
  id: UUID;
  name: string;
  icon?: string;
  color?: string;
  isSystem: boolean;
  sortOrder: number;
  createdAt: ISODateTime;
}

export interface Expense {
  id: UUID;
  tripId: UUID;
  title: string;
  amountMinor: number;
  currency: CurrencyCode;
  categoryId: UUID;
  category?: ExpenseCategory;
  description?: string;
  expenseDate: ISODateTime;
  paidBy: UUID;
  paidByUser?: User;
  createdBy: UUID;
  createdByUser?: User;
  splitMethod: SplitMethod;
  receiptUrl?: string;
  status: ExpenseStatus;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  deletedAt?: ISODateTime;
  splits?: ExpenseSplit[];
  categoryName?: string;
  paidByName?: string;
}

export interface ExpenseCreateRequest {
  tripId: UUID;
  title: string;
  amountMinor: number;
  currency?: CurrencyCode;
  categoryId: UUID;
  description?: string;
  expenseDate: ISODateTime;
  paidBy: UUID;
  splitMethod?: SplitMethod;
  receiptUrl?: string;
  customSplits?: ExpenseSplitRequest[];
  excludedParticipantIds?: UUID[];
}

export interface ExpenseUpdateRequest {
  title?: string;
  amountMinor?: number;
  currency?: CurrencyCode;
  categoryId?: UUID;
  description?: string;
  expenseDate?: ISODateTime;
  paidBy?: UUID;
  splitMethod?: SplitMethod;
  receiptUrl?: string;
  status?: ExpenseStatus;
  customSplits?: ExpenseSplitRequest[];
}

export interface ExpenseSplit {
  id: UUID;
  expenseId: UUID;
  beneficiaryType: BeneficiaryType;
  beneficiaryId: UUID;
  beneficiaryUser?: User;
  beneficiaryFamily?: Family;
  amountMinor: number;
  weight?: number;
  percentage?: number;
  isExcluded: boolean;
  createdAt: ISODateTime;
}

export interface ExpenseSplitRequest {
  beneficiaryType: BeneficiaryType;
  beneficiaryId: UUID;
  amountMinor: number;
  weight?: number;
  percentage?: number;
  isExcluded?: boolean;
}

export interface ExpenseSplitsBulkRequest {
  splits: ExpenseSplitRequest[];
}

export interface ExpenseSplitValidationResult {
  valid: boolean;
  totalAllocatedMinor: number;
  expenseAmountMinor: number;
  differenceMinor: number;
  errors: string[];
}

// ============================================
// SETTLEMENT TYPES
// ============================================

export type PaymentMethod = 'UPI' | 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'OTHER';
export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';

export interface ParticipantBalance {
  userId: UUID;
  user: User;
  totalPaidMinor: number;
  totalShareMinor: number;
  balanceMinor: number; // positive = gets back, negative = owes
  isFamily?: boolean;
  familyId?: UUID;
  familyName?: string;
}

export interface SettlementSuggestion {
  from: ParticipantBalance;
  to: ParticipantBalance;
  amountMinor: number;
}

export interface SettlementOptimizationResponse {
  suggestions: SettlementSuggestion[];
  totalTransfers: number;
  totalAmountMinor: number;
}

export interface Payment {
  id: UUID;
  tripId: UUID;
  senderId: UUID;
  sender?: User;
  receiverId: UUID;
  receiver?: User;
  amountMinor: number;
  currency: CurrencyCode;
  method: PaymentMethod;
  reference?: string;
  status: PaymentStatus;
  paymentDate: ISODateTime;
  verifiedAt?: ISODateTime;
  verifiedBy?: UUID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  senderName?: string;
  receiverName?: string;
  referenceId?: string;
  upiTransactionId?: string;
}

export interface PaymentCreateRequest {
  senderId: UUID;
  receiverId: UUID;
  amountMinor: number;
  currency?: CurrencyCode;
  method?: PaymentMethod;
  reference?: string;
  referenceId?: string;
  idempotencyKey?: string;
}

export interface UpiIntentRequest {
  senderId: UUID;
  receiverId: UUID;
  amountMinor: number;
  currency?: CurrencyCode;
  receiverUpiId: string;
  receiverName: string;
  note?: string;
}

export interface UpiIntentResponse {
  upiUrl: string;
  qrCodeDataUrl?: string;
  qrCodeData?: string;
}

export interface SettlementEngineResult {
  suggestions: SettlementSuggestion[];
  totalTransfers: number;
  totalAmountMinor: number;
  balances?: ParticipantBalance[];
}

export interface Settlement {
  id: UUID;
  tripId: UUID;
  fromUserId: UUID;
  toUserId: UUID;
  amountMinor: number;
  status: 'PENDING' | 'COMPLETED' | 'CONFIRMED' | 'CANCELLED';
  fromUserName?: string;
  toUserName?: string;
  paymentMethod?: PaymentMethod;
  referenceId?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface SettlementCreateRequest {
  fromUserId: UUID;
  toUserId: UUID;
  amountMinor: number;
  paymentMethod?: PaymentMethod;
  referenceId?: string;
  notes?: string;
}

export interface SettlementConfirmRequest {
  settlementId?: UUID;
  paymentMethod?: PaymentMethod;
  referenceId?: string;
}

export interface PaymentVerifyRequest {
  transactionId?: string;
  reference?: string;
  approved?: boolean;
  rejectionReason?: string;
}

// ============================================
// WEBHOOK TYPES
// ============================================

export type WebhookProvider = 'UPI' | 'RAZORPAY' | 'PHONEPE' | 'GOOGLE_PAY' | 'PAYTM' | 'CUSTOM';

export interface WebhookEvent {
  id: UUID;
  provider: WebhookProvider;
  eventType: string;
  paymentId?: UUID;
  externalId?: string;
  payload: string;
  signature?: string;
  processed: boolean;
  processedAt?: ISODateTime;
  errorMessage?: string;
  retryCount: number;
  createdAt: ISODateTime;
}

// ============================================
// MEDIA TYPES
// ============================================

export interface Media {
  id: UUID;
  tripId: UUID;
  uploadedById: UUID;
  uploadedByName: string;
  uploadedByAvatar?: string;
  fileUrl: string;
  thumbnailUrl?: string;
  fileType: string;
  fileSize: number;
  caption?: string;
  takenAt?: ISODateTime;
  latitude?: number;
  longitude?: number;
  likesCount: number;
  commentsCount: number;
  liked: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface MediaUploadResponse {
  uploadUrl: string;
  fileUrl: string;
  mediaId: UUID;
}

export interface MediaConfirmRequest {
  fileUrl: string;
  thumbnailUrl?: string;
  fileType: string;
  fileSize: number;
  caption?: string;
  takenAt?: ISODateTime;
  latitude?: number;
  longitude?: number;
}

export interface MediaUpdateRequest {
  caption?: string;
}

export interface MediaComment {
  id: UUID;
  mediaId: UUID;
  userId: UUID;
  userName: string;
  userAvatar?: string;
  content: string;
  parentCommentId?: UUID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface MediaCommentCreateRequest {
  content: string;
  parentCommentId?: UUID;
}

export interface LikeResponse {
  liked: boolean;
  likesCount: number;
}

// ============================================
// ACTIVITY FEED TYPES
// ============================================

export type ActivityType = 
  | 'MEDIA_UPLOAD'
  | 'MEDIA_LIKE'
  | 'MEDIA_COMMENT'
  | 'EXPENSE_ADDED'
  | 'EXPENSE_UPDATED'
  | 'SETTLEMENT_CREATED'
  | 'SETTLEMENT_CONFIRMED'
  | 'PAYMENT_RECORDED'
  | 'PAYMENT_VERIFIED'
  | 'ITINERARY_CREATED'
  | 'ITINERARY_UPDATED'
  | 'RECOMMENDATION_GENERATED'
  | 'RECOMMENDATION_APPLIED'
  | 'PARTICIPANT_JOINED'
  | 'FAMILY_CREATED'
  | 'TRIP_STARTED'
  | 'TRIP_COMPLETED';

export interface ActivityFeed {
  id: UUID;
  tripId: UUID;
  userId: UUID;
  userName: string;
  userAvatar?: string;
  type: ActivityType;
  message: string;
  referenceType?: string;
  referenceId?: UUID;
  metadataJson?: string;
  createdAt: ISODateTime;
}

// ============================================
// ITINERARY TYPES
// ============================================

export interface TripItinerary {
  id: UUID;
  tripId: UUID;
  version: number;
  title: string;
  description?: string;
  isActive: boolean;
  aiGenerated: boolean;
  generatedBy?: UUID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  days?: ItineraryDay[];
}

export interface ItineraryDay {
  id: UUID;
  itineraryId: UUID;
  dayNumber: number;
  date: ISODate;
  notes?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  activities?: ItineraryActivity[];
}

export interface ItineraryActivity {
  id: UUID;
  dayId: UUID;
  title: string;
  description?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  startTime?: ISOTime;
  endTime?: ISOTime;
  estimatedCostMinor?: number;
  category?: string;
  priority: number;
  orderIndex: number;
  isFlexible: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  progress?: ActivityProgress[];
}

export interface ActivityProgress {
  id: UUID;
  activityId: UUID;
  userId: UUID;
  user?: User;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED' | 'DELAYED';
  actualStart?: ISODateTime;
  actualEnd?: ISODateTime;
  notes?: string;
  updatedAt: ISODateTime;
}

export interface ActivityProgressUpdate {
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED' | 'DELAYED';
  actualStart?: ISODateTime;
  actualEnd?: ISODateTime;
  notes?: string;
}

// ============================================
// AI TYPES
// ============================================

export interface TripPreferences {
  id: UUID;
  tripId: UUID;
  preferencesJson: Record<string, unknown>;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface TripPreferencesUpdate {
  preferencesJson: Record<string, unknown>;
}

export type RecommendationType = 'SAVINGS' | 'OPTIMIZATION' | 'EXPERIENCE' | 'REMINDER';
export type RecommendationStatus = 'ACTIVE' | 'APPLIED' | 'DISMISSED' | 'EXPIRED';

export interface AiRecommendation {
  id: UUID;
  tripId: UUID;
  type: RecommendationType;
  title: string;
  description: string;
  impactEstimateMinor?: number;
  detailsJson?: Record<string, unknown>;
  status: RecommendationStatus;
  createdAt: ISODateTime;
  dismissedAt?: ISODateTime;
  appliedAt?: ISODateTime;
}

export interface AiRecommendationAction {
  action: 'APPLY' | 'DISMISS';
}

export interface AiConversation {
  id: UUID;
  tripId: UUID;
  userId: UUID;
  messagesJson: AiMessage[] | string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface AiMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: ISODateTime;
  toolCalls?: ToolCall[];
}

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
}

export interface AiChatResponse {
  response: string;
  conversationId: UUID;
  historyJson: string;
}

export interface CategorizeResponse {
  category: string;
}

// ============================================
// ANALYTICS TYPES
// ============================================

export interface TripAnalyticsOverview {
  totalExpensesMinor: number;
  estimatedBudgetMinor?: number;
  budgetUsedPercentage?: number;
  remainingBudgetMinor: number;
  totalExpensesCount: number;
  participantCount: number;
  familyCount: number;
  daysElapsed: number;
  daysRemaining: number;
}

export interface CategorySpending {
  categoryId: UUID;
  categoryName: string;
  categoryIcon?: string;
  categoryColor?: string;
  amountMinor: number;
  percentage: number;
  expenseCount: number;
}

export interface FamilySpending {
  familyId?: UUID;
  familyName: string;
  amountMinor: number;
  percentage: number;
  memberCount: number;
}

export interface IndividualSpending {
  userId: UUID;
  userName: string;
  userAvatar?: string;
  totalPaidMinor: number;
  totalShareMinor: number;
  balanceMinor: number;
  expenseCount: number;
}

export interface DailySpending {
  date: ISODate;
  amountMinor: number;
  expenseCount: number;
}

export interface BudgetVsActual {
  category: CategorySpending;
  budgetedMinor?: number;
  actualMinor: number;
  varianceMinor: number;
  variancePercentage: number;
}

export interface PostTripReport {
  trip: TripSummary;
  analytics: TripAnalyticsOverview;
  categoryBreakdown: CategorySpending[];
  familyBreakdown: FamilySpending[];
  individualBreakdown: IndividualSpending[];
  dailySpending: DailySpending[];
  budgetComparison: BudgetVsActual[];
  completedActivities: number;
  skippedActivities: number;
  recommendations: string[];
  generatedAt: ISODateTime;
}

// ============================================
// NOTIFICATION TYPES
// ============================================

export type NotificationType = 
  | 'TRIP_INVITATION'
  | 'NEW_PARTICIPANT'
  | 'NEW_EXPENSE'
  | 'EXPENSE_MODIFIED'
  | 'SETTLEMENT_REMINDER'
  | 'PAYMENT_CONFIRMED'
  | 'TRIP_ANNOUNCEMENT'
  | 'UPCOMING_ACTIVITY'
  | 'AI_RECOMMENDATION';

export interface Notification {
  id: UUID;
  userId: UUID;
  tripId?: UUID;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: UUID;
  isRead: boolean;
  readAt?: ISODateTime;
  createdAt: ISODateTime;
}

// ============================================
// UTILITY TYPES
// ============================================

export interface SelectOption<T = string> {
  label: string;
  value: T;
}

export interface FileUploadInfo {
  file: File;
  previewUrl?: string;
  progress?: number;
  error?: string;
}

export type SortDirection = 'asc' | 'desc';

export interface SortConfig<T = string> {
  key: T;
  direction: SortDirection;
}

export interface FilterConfig {
  [key: string]: unknown;
}