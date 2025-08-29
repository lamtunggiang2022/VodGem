import { NextApiRequest, NextApiResponse } from 'next'
import { sendSuccess, sendError } from '@/utils/response'
import { AuthUtils } from '@/utils/auth'
import { refreshTokenSchema } from '@/utils/validation'
import { prisma } from '@/lib/prisma'
import { AuthResponse } from '@/types/auth'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return sendError(res, 'Method not allowed', 405)
  }

  try {
    const validatedData = refreshTokenSchema.parse(req.body)
    const { refreshToken } = validatedData

    // Verify refresh token
    let decoded: { userId: string }
    try {
      decoded = AuthUtils.verifyRefreshToken(refreshToken)
    } catch (error) {
      return sendError(res, 'Invalid or expired refresh token', 401)
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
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
      return sendError(res, 'User not found', 401)
    }

    if (user.status.name !== 'active') {
      return sendError(res, 'User account is not active', 401)
    }

    // Generate new tokens
    const newAccessToken = AuthUtils.generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role.name
    })
    
    const newRefreshToken = AuthUtils.generateRefreshToken(user.id)

    const response: AuthResponse = {
      user: {
        id: user.id,
        email: user.email,
        role: user.role.name,
        status: user.status.name
      },
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      profile: user.profiles.length > 0 ? {
        id: user.profiles[0].id,
        name: user.profiles[0].name,
        avatarUrl: user.profiles[0].avatarUrl || undefined,
        language: user.profiles[0].language
      } : undefined
    }

    return sendSuccess(res, response, 'Token refreshed successfully')
  } catch (error) {
    console.error('Token refresh error:', error)
    
    if (error instanceof Error && error.name === 'ZodError') {
      return sendError(res, 'Invalid input data', 400)
    }
    
    return sendError(res, 'Token refresh failed', 500)
  }
}
