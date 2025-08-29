export interface JwtPayload {
  userId: string
  email: string
  role: string
  iat?: number
  exp?: number
}

export interface LoginRequest {
  email: string
  password: string
  deviceInfo?: {
    userAgent: string
    ip: string
  }
}

export interface RegisterRequest {
  email: string
  password: string
  name: string
  language?: string
}

export interface OTPRequest {
  email: string
}

export interface OTPVerifyRequest {
  email: string
  otp: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface AuthResponse {
  user: {
    id: string
    email: string
    role: string
    status: string
  }
  accessToken: string
  refreshToken: string
  profile?: {
    id: string
    name: string
    avatarUrl?: string
    language: string
  }
}

export interface PasswordResetRequest {
  email: string
}

export interface PasswordResetConfirmRequest {
  token: string
  newPassword: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface UpdateProfileRequest {
  name?: string
  avatarUrl?: string
  language?: string
}

export interface ParentalControlRequest {
  pin?: string
  ageRatingLimitId?: string
}

export interface VerifyParentalPinRequest {
  pin: string
}
