import { NextApiRequest, NextApiResponse } from 'next'
import { sendSuccess, sendError } from '@/utils/response'
import { AuthUtils } from '@/utils/auth'
import { registerSchema } from '@/utils/validation'
import { withRateLimit } from '@/middleware/rateLimiting'
import { prisma } from '@/lib/prisma'
import { AuthResponse } from '@/types/auth'

async function registerHandler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return sendError(res, 'Method not allowed', 405)
  }

  try {
    const validatedData = registerSchema.parse(req.body)
    const { email, password, name, language } = validatedData

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    })

    if (existingUser) {
      return sendError(res, 'User with this email already exists', 409)
    }

    // Get default role and status
    const viewerRole = await prisma.userRole.findUnique({
      where: { name: 'viewer' }
    })
    
    const activeStatus = await prisma.userStatus.findUnique({
      where: { name: 'active' }
    })

    if (!viewerRole || !activeStatus) {
      return sendError(res, 'System configuration error', 500)
    }

    // Hash password
    const passwordHash = await AuthUtils.hashPassword(password)

    // Create user with profile in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash,
          roleId: viewerRole.id,
          statusId: activeStatus.id
        },
        include: {
          role: true,
          status: true
        }
      })

      const profile = await tx.profile.create({
        data: {
          userId: user.id,
          name,
          language: language || 'vi-VN'
        }
      })

      return { user, profile }
    })

    // Generate tokens
    const accessToken = AuthUtils.generateAccessToken({
      userId: result.user.id,
      email: result.user.email,
      role: result.user.role.name
    })
    
    const refreshToken = AuthUtils.generateRefreshToken(result.user.id)

    // TODO: Send verification email

    const response: AuthResponse = {
      user: {
        id: result.user.id,
        email: result.user.email,
        role: result.user.role.name,
        status: result.user.status.name
      },
      accessToken,
      refreshToken,
      profile: {
        id: result.profile.id,
        name: result.profile.name,
        avatarUrl: result.profile.avatarUrl || undefined,
        language: result.profile.language
      }
    }

  return sendSuccess(res, response, 'Registration successful.', 201)
  } catch (error) {
    console.error('Registration error:', error)
    
    if (error instanceof Error && error.name === 'ZodError') {
      return sendError(res, 'Invalid input data', 400)
    }
    
    return sendError(res, 'Registration failed', 500)
  }
}

export default withRateLimit(registerHandler, 'api')
