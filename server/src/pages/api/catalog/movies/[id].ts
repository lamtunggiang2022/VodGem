import { NextApiRequest, NextApiResponse } from 'next'
import { sendSuccess, sendError } from '@/utils/response'
import { prisma } from '@/lib/prisma'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return sendError(res, 'Method not allowed', 405)
  }

  try {
    const { id } = req.query

    if (!id || typeof id !== 'string') {
      return sendError(res, 'Movie ID is required', 400)
    }

    const movie = await prisma.content.findUnique({
      where: { id },
      include: {
        contentType: true,
        ageRating: true,
        genres: {
          include: {
            genre: true
          }
        },
        seasons: {
          orderBy: { seasonNumber: 'asc' },
          include: {
            episodes: {
              orderBy: { episodeNumber: 'asc' }
            }
          }
        },
        ratings: {
          select: {
            ratingValue: true
          }
        },
        comments: {
          where: {
            status: {
              name: 'visible'
            },
            parentCommentId: null // Only top-level comments
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            profile: {
              select: {
                id: true,
                name: true,
                avatarUrl: true
              }
            },
            replies: {
              orderBy: { createdAt: 'asc' },
              include: {
                profile: {
                  select: {
                    id: true,
                    name: true,
                    avatarUrl: true
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!movie) {
      return sendError(res, 'Movie not found', 404)
    }

    // Calculate average rating
    const averageRating = movie.ratings.length > 0
      ? movie.ratings.reduce((sum: number, rating: any) => sum + rating.ratingValue, 0) / movie.ratings.length
      : 0

    // Get related content (same genre, different movie)
    const relatedMovies = await prisma.content.findMany({
      where: {
        id: { not: movie.id },
        genres: {
          some: {
            genreId: {
              in: movie.genres.map((g: any) => g.genreId)
            }
          }
        }
      },
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        contentType: true,
        ageRating: true,
        genres: {
          include: {
            genre: true
          }
        }
      }
    })

    const transformedMovie = {
      id: movie.id,
      title: movie.title,
      description: movie.description,
      releaseDate: movie.releaseDate?.toISOString().split('T')[0],
      durationInMinutes: movie.durationInMinutes,
      posterUrl: movie.posterUrl,
      trailerUrl: movie.trailerUrl,
      contentType: movie.contentType.name,
      ageRating: {
        id: movie.ageRating.id,
        name: movie.ageRating.name,
        description: movie.ageRating.description
      },
      genres: movie.genres.map((g: any) => ({
        id: g.genre.id,
        name: g.genre.name
      })),
      seasons: movie.seasons.map((season: any) => ({
        id: season.id,
        seasonNumber: season.seasonNumber,
        title: season.title,
        episodeCount: season.episodes.length,
        episodes: season.episodes.map((episode: any) => ({
          id: episode.id,
          episodeNumber: episode.episodeNumber,
          title: episode.title,
          description: episode.description,
          durationInMinutes: episode.durationInMinutes,
          thumbnailUrl: episode.thumbnailUrl,
          hlsManifestUrl: episode.hlsManifestUrl
        }))
      })),
      averageRating: Number(averageRating.toFixed(1)),
      ratingsCount: movie.ratings.length,
      comments: movie.comments.map((comment: any) => ({
        id: comment.id,
        content: comment.content,
        createdAt: comment.createdAt.toISOString(),
        profile: comment.profile,
        repliesCount: comment.replies.length,
        replies: comment.replies.map((reply: any) => ({
          id: reply.id,
          content: reply.content,
          createdAt: reply.createdAt.toISOString(),
          profile: reply.profile
        }))
      })),
      relatedMovies: relatedMovies.map((related: any) => ({
        id: related.id,
        title: related.title,
        posterUrl: related.posterUrl,
        contentType: related.contentType.name,
        ageRating: related.ageRating.name,
        genres: related.genres.map((g: any) => g.genre.name)
      })),
      createdAt: movie.createdAt.toISOString(),
      updatedAt: movie.updatedAt.toISOString()
    }

    return sendSuccess(res, transformedMovie, 'Movie details retrieved successfully')
  } catch (error) {
    console.error('Movie details fetch error:', error)
    return sendError(res, 'Failed to fetch movie details', 500)
  }
}
