export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface User {
  id: string
  email: string
  role: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface Profile {
  id: string
  userId: string
  name: string
  avatarUrl?: string
  language: string
  ageRatingLimitId?: string
  createdAt: string
  updatedAt: string
}

export interface Content {
  id: string
  contentTypeId: string
  title: string
  description?: string
  releaseDate?: string
  durationInMinutes?: number
  posterUrl?: string
  trailerUrl?: string
  ageRatingId: string
  createdAt: string
  updatedAt: string
  genres?: Genre[]
  contentType?: ContentType
  ageRating?: AgeRating
}

export interface Genre {
  id: string
  name: string
}

export interface ContentType {
  id: string
  name: string
}

export interface AgeRating {
  id: string
  name: string
  description?: string
}

export interface Season {
  id: string
  seriesId: string
  seasonNumber: number
  title?: string
  episodes?: Episode[]
  createdAt: string
  updatedAt: string
}

export interface Episode {
  id: string
  seasonId: string
  episodeNumber: number
  title: string
  description?: string
  durationInMinutes?: number
  hlsManifestUrl?: string
  thumbnailUrl?: string
  createdAt: string
  updatedAt: string
}

export interface ViewingProgress {
  id: string
  profileId: string
  contentId?: string
  episodeId?: string
  progressSeconds: number
  lastWatchedAt: string
}

export interface WatchlistItem {
  id: string
  profileId: string
  contentId: string
  addedAt: string
  content?: Content
}

export interface Rating {
  id: string
  profileId: string
  contentId: string
  ratingValue: number
  createdAt: string
  updatedAt: string
}

export interface Comment {
  id: string
  profileId: string
  contentId: string
  parentCommentId?: string
  content: string
  statusId: string
  createdAt: string
  updatedAt: string
  profile?: Profile
  replies?: Comment[]
}

export interface Plan {
  id: string
  name: string
  description?: string
  price: number
  currency: string
  billingCycleId: string
  isActive: boolean
  createdAt: string
  billingCycle?: BillingCycle
}

export interface BillingCycle {
  id: string
  name: string
}

export interface Subscription {
  id: string
  userId: string
  planId: string
  statusId: string
  startDate: string
  endDate?: string
  autoRenews: boolean
  createdAt: string
  plan?: Plan
  status?: SubscriptionStatus
}

export interface SubscriptionStatus {
  id: string
  name: string
}

export interface Invoice {
  id: string
  subscriptionId: string
  amountDue: number
  amountPaid?: number
  statusId: string
  dueDate?: string
  paidAt?: string
  paymentGatewayRef?: string
  createdAt: string
  status?: InvoiceStatus
}

export interface InvoiceStatus {
  id: string
  name: string
}

export interface Notification {
  id: string
  userId: string
  typeId: string
  title: string
  message?: string
  relatedContentId?: string
  isRead: boolean
  createdAt: string
  type?: NotificationType
  relatedContent?: Content
}

export interface NotificationType {
  id: string
  name: string
}

export interface IngestJob {
  id: string
  episodeId?: string
  submittedByUserId?: string
  sourceFilePath: string
  statusId: string
  progressPercentage: number
  errorLog?: string
  createdAt: string
  completedAt?: string
  status?: IngestJobStatus
  episode?: Episode
}

export interface IngestJobStatus {
  id: string
  name: string
}
