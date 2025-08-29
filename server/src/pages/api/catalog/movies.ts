import { NextApiRequest, NextApiResponse } from 'next'
import { sendSuccess, sendError, sendPaginatedResponse } from '@/utils/response'
import { searchSchema } from '@/utils/validation'
import { withRateLimit } from '@/middleware/rateLimiting'
import { prisma } from '@/lib/prisma'

async function moviesHandler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return sendError(res, 'Method not allowed', 405)
  }

  try {
    const validatedQuery = searchSchema.parse(req.query)
    const { q, genre, year, sort, order, page, limit } = validatedQuery

    const skip = (page - 1) * limit
    const take = limit

    // Build where clause
    const where: any = {}

    // Text search in title and description
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } }
      ]
    }

    // Filter by genre
    if (genre) {
      where.genres = {
        some: {
          genreId: genre
        }
      }
    }

    // Filter by year
    if (year) {
      where.releaseDate = {
        gte: new Date(`${year}-01-01`),
        lte: new Date(`${year}-12-31`)
      }
    }

    // Build order by clause
    const orderBy: any = {}
    switch (sort) {
      case 'title':
        orderBy.title = order
        break
      case 'release_date':
        orderBy.releaseDate = order
        break
      case 'rating':
        // TODO: Implement average rating calculation
        orderBy.createdAt = order
        break
      default:
        orderBy.createdAt = order
    }

    // Get total count
    const total = await prisma.content.count({ where })

    // Get paginated results
    const movies = await prisma.content.findMany({
      where,
      skip,
      take,
      orderBy,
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
              orderBy: { episodeNumber: 'asc' },
              take: 5 // Limit episodes for performance
            }
          }
        }
      }
    })

    // Transform data for response
    const transformedMovies = movies.map(movie => ({
      id: movie.id,
      title: movie.title,
      description: movie.description,
      releaseDate: movie.releaseDate?.toISOString().split('T')[0],
      durationInMinutes: movie.durationInMinutes,
      posterUrl: movie.posterUrl,
      trailerUrl: movie.trailerUrl,
      contentType: movie.contentType.name,
      ageRating: {
        name: movie.ageRating.name,
        description: movie.ageRating.description
      },
      genres: movie.genres.map(g => ({
        id: g.genre.id,
        name: g.genre.name
      })),
      seasonsCount: movie.seasons.length,
      episodesCount: movie.seasons.reduce((total, season) => total + season.episodes.length, 0),
      createdAt: movie.createdAt.toISOString(),
      updatedAt: movie.updatedAt.toISOString()
    }))

    return sendPaginatedResponse(
      res,
      transformedMovies,
      page,
      limit,
      total,
      'Movies retrieved successfully'
    )
  } catch (error) {
    console.error('Movies fetch error:', error)
    
    if (error instanceof Error && error.name === 'ZodError') {
      return sendError(res, 'Invalid query parameters', 400)
    }
    
    return sendError(res, 'Failed to fetch movies', 500)
  }
}

export default withRateLimit(moviesHandler, 'search')
