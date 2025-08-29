import { NextApiRequest, NextApiResponse } from 'next'
import { RateLimiterRedis } from 'rate-limiter-flexible'
import Redis from 'ioredis'
import { sendError } from '@/utils/response'

// Redis connection
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379')

// Rate limiters for different endpoints
const loginLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: 'login_fail',
  points: 5, // Number of attempts
  duration: 900, // Per 15 minutes
  blockDuration: 900, // Block for 15 minutes
})

const apiLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: 'api_req',
  points: 100, // Number of requests
  duration: 900, // Per 15 minutes
})

const otpLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: 'otp_req',
  points: 3, // Number of OTP requests
  duration: 600, // Per 10 minutes
  blockDuration: 3600, // Block for 1 hour
})

const commentLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: 'comment',
  points: 10, // Number of comments
  duration: 3600, // Per 1 hour
})

const searchLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: 'search',
  points: 50, // Number of searches
  duration: 300, // Per 5 minutes
})

function getClientIdentifier(req: NextApiRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  const ip = typeof forwarded === 'string' 
    ? forwarded.split(',')[0].trim()
    : req.socket.remoteAddress
  
  return ip || 'unknown'
}

export function withRateLimit(
  handler: (req: NextApiRequest, res: NextApiResponse) => Promise<void>,
  limiterType: 'login' | 'api' | 'otp' | 'comment' | 'search' = 'api'
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const clientId = getClientIdentifier(req)
    
    let limiter: RateLimiterRedis
    
    switch (limiterType) {
      case 'login':
        limiter = loginLimiter
        break
      case 'otp':
        limiter = otpLimiter
        break
      case 'comment':
        limiter = commentLimiter
        break
      case 'search':
        limiter = searchLimiter
        break
      default:
        limiter = apiLimiter
    }

    try {
      await limiter.consume(clientId)
      return handler(req, res)
    } catch (rejRes: any) {
      const remainingPoints = rejRes?.remainingPoints || 0
      const msBeforeNext = rejRes?.msBeforeNext || 0
      const totalHits = rejRes?.totalHits || 0

      res.setHeader('Retry-After', Math.round(msBeforeNext / 1000) || 1)
      res.setHeader('X-RateLimit-Limit', limiter.points)
      res.setHeader('X-RateLimit-Remaining', remainingPoints)
      res.setHeader('X-RateLimit-Reset', new Date(Date.now() + msBeforeNext).toISOString())

      return sendError(
        res,
        `Too many requests. Please try again in ${Math.round(msBeforeNext / 1000)} seconds.`,
        429
      )
    }
  }
}

export async function resetRateLimit(
  identifier: string,
  limiterType: 'login' | 'api' | 'otp' | 'comment' | 'search' = 'api'
): Promise<void> {
  let limiter: RateLimiterRedis
  
  switch (limiterType) {
    case 'login':
      limiter = loginLimiter
      break
    case 'otp':
      limiter = otpLimiter
      break
    case 'comment':
      limiter = commentLimiter
      break
    case 'search':
      limiter = searchLimiter
      break
    default:
      limiter = apiLimiter
  }

  await limiter.delete(identifier)
}
