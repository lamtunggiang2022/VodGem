import { NextApiRequest, NextApiResponse } from 'next'
import { AuthUtils } from '@/utils/auth'
import { sendError } from '@/utils/response'
import { JwtPayload } from '@/types/auth'
import { prisma } from '@/lib/prisma'

export interface AuthenticatedRequest extends NextApiRequest {
  user: JwtPayload & {
    profile?: {
      id: string
      name: string
      language: string
    }
  }
}

export function withAuth(
  handler: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>,
  options: { requiresProfile?: boolean } = {}
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      const authHeader = req.headers.authorization
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return sendError(res, 'Access token is required', 401)
      }

      const token = authHeader.substring(7)
      let decoded: JwtPayload

      try {
        decoded = AuthUtils.verifyAccessToken(token)
      } catch (error) {
        return sendError(res, 'Invalid or expired token', 401)
      }

      // Verify user still exists and is active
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

      // If profile is required but user doesn't have one
      if (options.requiresProfile && user.profiles.length === 0) {
        return sendError(res, 'User profile is required', 400)
      }

      // Attach user info to request
      ;(req as AuthenticatedRequest).user = {
        ...decoded,
        role: user.role.name,
        profile: user.profiles.length > 0 ? {
          id: user.profiles[0].id,
          name: user.profiles[0].name,
          language: user.profiles[0].language
        } : undefined
      }

      return handler(req as AuthenticatedRequest, res)
    } catch (error) {
      console.error('Auth middleware error:', error)
      return sendError(res, 'Authentication failed', 500)
    }
  }
}

export function withRole(
  handler: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>,
  allowedRoles: string[]
) {
  return withAuth(async (req: AuthenticatedRequest, res: NextApiResponse) => {
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(res, 'Insufficient permissions', 403)
    }
    
    return handler(req, res)
  })
}

export function withAdmin(
  handler: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>
) {
  return withRole(handler, ['admin', 'super_admin'])
}

export function withSuperAdmin(
  handler: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>
) {
  return withRole(handler, ['super_admin'])
}
