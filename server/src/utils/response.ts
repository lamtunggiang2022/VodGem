import { NextApiResponse } from 'next'
import { ApiResponse, PaginatedResponse } from '@/types/api'

export function sendSuccess<T>(
  res: NextApiResponse,
  data?: T,
  message?: string,
  statusCode: number = 200
): void {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message
  }
  res.status(statusCode).json(response)
}

export function sendError(
  res: NextApiResponse,
  error: string,
  statusCode: number = 400
): void {
  const response: ApiResponse = {
    success: false,
    error
  }
  res.status(statusCode).json(response)
}

export function sendPaginatedResponse<T>(
  res: NextApiResponse,
  data: T[],
  page: number,
  limit: number,
  total: number,
  message?: string
): void {
  const totalPages = Math.ceil(total / limit)
  
  const response: PaginatedResponse<T> = {
    success: true,
    data,
    message,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  }
  
  res.status(200).json(response)
}
