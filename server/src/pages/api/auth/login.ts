import { NextApiRequest, NextApiResponse } from 'next'
import { sendSuccess, sendError } from '@/utils/response'
import { AuthUtils, validateEmail } from '@/utils/auth'
import { loginSchema } from '@/utils/validation'
import { withRateLimit } from '@/middleware/rateLimiting'
import { prisma } from '@/lib/prisma'
import { AuthResponse } from '@/types/auth'

async function loginHandler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return sendError(res, 'Method not allowed', 405)
  }

  try {
    const validatedData = loginSchema.parse(req.body)
    const { email, password } = validatedData

    // Find user with role and status
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        role: true,
        status: true,
        profiles: {
          take: 1,
          orderBy: { createdAt: 'asc' }
        }
      }
    })

    if (!user) {
      return sendError(res, 'Invalid email or password', 401)
    }

    if (user.status.name !== 'active') {
      return sendError(res, 'Account is not active. Please verify your email or contact support.', 401)
    }

    if (!user.passwordHash) {
      return sendError(res, 'Please use OAuth or reset your password', 401)
    }

    // Verify password
    const isPasswordValid = await AuthUtils.comparePassword(password, user.passwordHash)
    if (!isPasswordValid) {
      return sendError(res, 'Invalid email or password', 401)
    }

    // Generate tokens
    const accessToken = AuthUtils.generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role.name
    })
    
    const refreshToken = AuthUtils.generateRefreshToken(user.id)

    // Store refresh token in database (optional - for token rotation)
    // TODO: Implement refresh token storage

    const response: AuthResponse = {
      user: {
        id: user.id,
        email: user.email,
        role: user.role.name,
        status: user.status.name
      },
      accessToken,
      refreshToken,
      profile: user.profiles.length > 0 ? {
        id: user.profiles[0].id,
        name: user.profiles[0].name,
        avatarUrl: user.profiles[0].avatarUrl || undefined,
        language: user.profiles[0].language
      } : undefined
    }

    return sendSuccess(res, response, 'Login successful')
  } catch (error) {
    console.error('Login error:', error)
    
    if (error instanceof Error && error.name === 'ZodError') {
      return sendError(res, 'Invalid input data', 400)
    }
    
    return sendError(res, 'Login failed', 500)
  }
}

export default withRateLimit(loginHandler, 'login')
