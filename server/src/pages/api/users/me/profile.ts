import { NextApiResponse } from 'next'
import { sendSuccess, sendError } from '@/utils/response'
import { updateProfileSchema } from '@/utils/validation'
import { withAuth, AuthenticatedRequest } from '@/middleware/auth'
import { prisma } from '@/lib/prisma'

async function profileHandler(
  req: AuthenticatedRequest,
  res: NextApiResponse
) {
  const profileId = req.user.profile?.id

  if (!profileId) {
    return sendError(res, 'User profile not found', 404)
  }

  if (req.method === 'GET') {
    try {
      const profile = await prisma.profile.findUnique({
        where: { id: profileId },
        include: {
          ageRatingLimit: true,
          user: {
            select: {
              email: true,
              role: {
                select: {
                  name: true
                }
              },
              status: {
                select: {
                  name: true
                }
              }
            }
          }
        }
      })

      if (!profile) {
        return sendError(res, 'Profile not found', 404)
      }

      const responseData = {
        id: profile.id,
        name: profile.name,
        avatarUrl: profile.avatarUrl,
        language: profile.language,
        ageRatingLimit: profile.ageRatingLimit ? {
          id: profile.ageRatingLimit.id,
          name: profile.ageRatingLimit.name,
          description: profile.ageRatingLimit.description
        } : null,
        hasParentalPin: !!profile.parentalPinHash,
        user: {
          email: profile.user.email,
          role: profile.user.role.name,
          status: profile.user.status.name
        },
        createdAt: profile.createdAt.toISOString(),
        updatedAt: profile.updatedAt.toISOString()
      }

      return sendSuccess(res, responseData, 'Profile retrieved successfully')
    } catch (error) {
      console.error('Profile fetch error:', error)
      return sendError(res, 'Failed to fetch profile', 500)
    }
  }

  if (req.method === 'PUT') {
    try {
      const validatedData = updateProfileSchema.parse(req.body)

      const updatedProfile = await prisma.profile.update({
        where: { id: profileId },
        data: validatedData,
        include: {
          ageRatingLimit: true
        }
      })

      const responseData = {
        id: updatedProfile.id,
        name: updatedProfile.name,
        avatarUrl: updatedProfile.avatarUrl,
        language: updatedProfile.language,
        ageRatingLimit: updatedProfile.ageRatingLimit ? {
          id: updatedProfile.ageRatingLimit.id,
          name: updatedProfile.ageRatingLimit.name,
          description: updatedProfile.ageRatingLimit.description
        } : null,
        hasParentalPin: !!updatedProfile.parentalPinHash,
        updatedAt: updatedProfile.updatedAt.toISOString()
      }

      return sendSuccess(res, responseData, 'Profile updated successfully')
    } catch (error) {
      console.error('Profile update error:', error)
      
      if (error instanceof Error && error.name === 'ZodError') {
        return sendError(res, 'Invalid input data', 400)
      }
      
      return sendError(res, 'Failed to update profile', 500)
    }
  }

  return sendError(res, 'Method not allowed', 405)
}

export default withAuth(profileHandler, { requiresProfile: true })
