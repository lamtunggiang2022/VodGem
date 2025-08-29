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
    // Check database connection
    await prisma.$queryRaw`SELECT 1`
    
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      version: '1.0.0',
      services: {
        database: 'connected',
        redis: 'connected' // TODO: Add Redis health check
      }
    }

    return sendSuccess(res, healthStatus, 'Service is healthy')
  } catch (error) {
    console.error('Health check failed:', error)
    return sendError(res, 'Service unhealthy', 503)
  }
}
