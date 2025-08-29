import { NextApiResponse } from 'next'
import { sendSuccess, sendError } from '@/utils/response'
import { updateProgressSchema, paginationSchema } from '@/utils/validation'
import { withAuth, AuthenticatedRequest } from '@/middleware/auth'
import { prisma } from '@/lib/prisma'

async function progressHandler(
  req: AuthenticatedRequest,
  res: NextApiResponse
) {
  const profileId = req.user.profile?.id

  if (!profileId) {
    return sendError(res, 'User profile not found', 404)
  }

  if (req.method === 'GET') {
    try {
      const validatedQuery = paginationSchema.parse(req.query)
      const { page, limit } = validatedQuery

      const skip = (page - 1) * limit
      const take = limit

      const total = await prisma.viewingProgress.count({
        where: { profileId }
      })

      const progressItems = await prisma.viewingProgress.findMany({
        where: { profileId },
        skip,
        take,
        orderBy: { lastWatchedAt: 'desc' },
        include: {
          content: {
            include: {
              contentType: true,
              ageRating: true
            }
          },
          episode: {
            include: {
              season: {
                include: {
                  series: {
                    include: {
                      contentType: true,
                      ageRating: true
                    }
                  }
                }
              }
            }
          }
        }
      })

      const transformedProgress = progressItems.map((item: any) => {
        if (item.content) {
          // Movie progress
          return {
            id: item.id,
            type: 'movie',
            progressSeconds: item.progressSeconds,
            lastWatchedAt: item.lastWatchedAt.toISOString(),
            content: {
              id: item.content.id,
              title: item.content.title,
              posterUrl: item.content.posterUrl,
              durationInMinutes: item.content.durationInMinutes,
              contentType: item.content.contentType.name,
              ageRating: item.content.ageRating.name
            }
          }
        } else {
          // Episode progress
          return {
            id: item.id,
            type: 'episode',
            progressSeconds: item.progressSeconds,
            lastWatchedAt: item.lastWatchedAt.toISOString(),
            episode: {
              id: item.episode.id,
              title: item.episode.title,
              episodeNumber: item.episode.episodeNumber,
              durationInMinutes: item.episode.durationInMinutes,
              thumbnailUrl: item.episode.thumbnailUrl
            },
            season: {
              id: item.episode.season.id,
              seasonNumber: item.episode.season.seasonNumber,
              title: item.episode.season.title
            },
            series: {
              id: item.episode.season.series.id,
              title: item.episode.season.series.title,
              posterUrl: item.episode.season.series.posterUrl,
              contentType: item.episode.season.series.contentType.name,
              ageRating: item.episode.season.series.ageRating.name
            }
          }
        }
      })

      return sendSuccess(res, {
        progress: transformedProgress,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }, 'Viewing progress retrieved successfully')
    } catch (error) {
      console.error('Progress fetch error:', error)
      
      if (error instanceof Error && error.name === 'ZodError') {
        return sendError(res, 'Invalid query parameters', 400)
      }
      
      return sendError(res, 'Failed to fetch viewing progress', 500)
    }
  }

  if (req.method === 'PUT') {
    try {
      const validatedData = updateProgressSchema.parse(req.body)
      const { contentId, episodeId, progressSeconds } = validatedData

      // Upsert viewing progress
      const progressItem = await prisma.viewingProgress.upsert({
        where: {
          profileId_contentId_episodeId: {
            profileId,
            contentId: contentId === undefined ? "" : contentId,
            episodeId: episodeId === undefined ? "" : episodeId
          }
        },
        update: {
          progressSeconds,
          lastWatchedAt: new Date()
        },
        create: {
          profileId,
          contentId: contentId || null,
          episodeId: episodeId || null,
          progressSeconds,
          lastWatchedAt: new Date()
        }
      })

      return sendSuccess(res, progressItem, 'Viewing progress updated successfully')
    } catch (error) {
      console.error('Progress update error:', error)
      
      if (error instanceof Error && error.name === 'ZodError') {
        return sendError(res, 'Invalid input data', 400)
      }
      
      return sendError(res, 'Failed to update viewing progress', 500)
    }
  }

  return sendError(res, 'Method not allowed', 405)
}

export default withAuth(progressHandler, { requiresProfile: true })
