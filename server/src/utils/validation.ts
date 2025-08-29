import { z } from 'zod'

// Auth validation schemas
export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/\d/, 'Password must contain at least one number')
    .regex(/[!@#$%^&*(),.?":{}|<>]/, 'Password must contain at least one special character'),
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  language: z.string().optional().default('vi-VN'),
})

export const otpRequestSchema = z.object({
  email: z.string().email('Invalid email format'),
})

export const otpVerifySchema = z.object({
  email: z.string().email('Invalid email format'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
})

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
})

// Profile validation schemas
export const updateProfileSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be less than 100 characters').optional(),
  avatarUrl: z.string().url('Invalid URL format').optional(),
  language: z.string().length(5, 'Language must be in format: en-US').optional(),
})

export const parentalControlSchema = z.object({
  pin: z.string().length(4, 'PIN must be 4 digits').regex(/^\d+$/, 'PIN must contain only numbers').optional(),
  ageRatingLimitId: z.string().uuid('Invalid age rating ID').optional(),
})

// Content validation schemas
export const createContentSchema = z.object({
  contentTypeId: z.string().uuid('Invalid content type ID'),
  title: z.string().min(1, 'Title is required').max(255, 'Title must be less than 255 characters'),
  description: z.string().optional(),
  releaseDate: z.string().datetime().optional(),
  durationInMinutes: z.number().positive('Duration must be positive').optional(),
  posterUrl: z.string().url('Invalid poster URL').optional(),
  trailerUrl: z.string().url('Invalid trailer URL').optional(),
  ageRatingId: z.string().uuid('Invalid age rating ID'),
  genreIds: z.array(z.string().uuid('Invalid genre ID')).optional(),
})

export const updateContentSchema = createContentSchema.partial()

// Season validation schemas
export const createSeasonSchema = z.object({
  seriesId: z.string().uuid('Invalid series ID'),
  seasonNumber: z.number().positive('Season number must be positive'),
  title: z.string().max(255, 'Title must be less than 255 characters').optional(),
})

export const updateSeasonSchema = createSeasonSchema.partial().omit({ seriesId: true })

// Episode validation schemas
export const createEpisodeSchema = z.object({
  seasonId: z.string().uuid('Invalid season ID'),
  episodeNumber: z.number().positive('Episode number must be positive'),
  title: z.string().min(1, 'Title is required').max(255, 'Title must be less than 255 characters'),
  description: z.string().optional(),
  durationInMinutes: z.number().positive('Duration must be positive').optional(),
  hlsManifestUrl: z.string().url('Invalid HLS manifest URL').optional(),
  thumbnailUrl: z.string().url('Invalid thumbnail URL').optional(),
})

export const updateEpisodeSchema = createEpisodeSchema.partial().omit({ seasonId: true })

// Comment validation schemas
export const createCommentSchema = z.object({
  contentId: z.string().uuid('Invalid content ID'),
  parentCommentId: z.string().uuid('Invalid parent comment ID').optional(),
  content: z.string().min(1, 'Comment content is required').max(1000, 'Comment must be less than 1000 characters'),
})

export const updateCommentSchema = z.object({
  content: z.string().min(1, 'Comment content is required').max(1000, 'Comment must be less than 1000 characters'),
})

// Rating validation schemas
export const createRatingSchema = z.object({
  contentId: z.string().uuid('Invalid content ID'),
  ratingValue: z.number().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
})

// Viewing progress validation schemas
export const updateProgressSchema = z.object({
  contentId: z.string().uuid('Invalid content ID').optional(),
  episodeId: z.string().uuid('Invalid episode ID').optional(),
  progressSeconds: z.number().min(0, 'Progress cannot be negative'),
}).refine((data) => data.contentId || data.episodeId, {
  message: 'Either contentId or episodeId must be provided',
})

// Watchlist validation schemas
export const addToWatchlistSchema = z.object({
  contentId: z.string().uuid('Invalid content ID'),
})

// Billing validation schemas
export const createCheckoutSchema = z.object({
  planId: z.string().uuid('Invalid plan ID'),
  promoCode: z.string().optional(),
})

// Query validation schemas
export const paginationSchema = z.object({
  page: z.string().regex(/^\d+$/, 'Page must be a number').transform(Number).refine(n => n > 0, 'Page must be positive').optional().default('1'),
  limit: z.string().regex(/^\d+$/, 'Limit must be a number').transform(Number).refine(n => n > 0 && n <= 100, 'Limit must be between 1 and 100').optional().default('20'),
})

export const searchSchema = z.object({
  q: z.string().min(1, 'Query is required').max(100, 'Query must be less than 100 characters'),
  genre: z.string().uuid('Invalid genre ID').optional(),
  year: z.string().regex(/^\d{4}$/, 'Year must be 4 digits').optional(),
  sort: z.enum(['title', 'release_date', 'rating', 'created_at']).optional().default('created_at'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
}).merge(paginationSchema)
