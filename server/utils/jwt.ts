import jwt from 'jsonwebtoken'
import type { JwtPayload } from '@@/shared/types/auth'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d'

/**
 * Generate JWT access token
 */
export function generateAccessToken(
  userId: string | number,
  email: string,
  rememberMe: boolean = false
): { token: string; expiresAt: Date } {
  const payload = { userId: userId.toString(), email }
  const expiresIn = rememberMe ? '30d' : JWT_EXPIRES_IN

  return {
    token: jwt.sign(payload as object, JWT_SECRET, {
      expiresIn
    } as jwt.SignOptions),
    expiresAt: new Date(Date.now() + parseTimeToMs(expiresIn))
  }
}

/**
 * Parse time string to milliseconds
 */
function parseTimeToMs(timeStr: string): number {
  const match = timeStr.match(/^(\d+)([smhd])$/)
  if (!match || !match[1] || !match[2]) return 15 * 60 * 1000 // Default to 15 minutes

  const value = parseInt(match[1])
  const unit = match[2]

  switch (unit) {
    case 's': return value * 1000
    case 'm': return value * 60 * 1000
    case 'h': return value * 60 * 60 * 1000
    case 'd': return value * 24 * 60 * 60 * 1000
    default: return 15 * 60 * 1000
  }
}

/**
 * Generate JWT refresh token
 */
export function generateRefreshToken(userId: string | number, email: string): { token: string; expiresAt: Date } {
  const payload = { userId: userId.toString(), email }

  return {
    token: jwt.sign(payload as object, JWT_SECRET, {
      expiresIn: JWT_REFRESH_EXPIRES_IN
    } as jwt.SignOptions),
    expiresAt: new Date(Date.now() + parseTimeToMs(JWT_REFRESH_EXPIRES_IN))
  }
}

/**
 * Generate both access and refresh tokens
 */
export function generateTokens(payload: { userId: string | number; email: string }) {
  const accessTokenResult = generateAccessToken(payload.userId, payload.email, false)
  const refreshTokenResult = generateRefreshToken(payload.userId, payload.email)

  return {
    accessToken: accessTokenResult.token,
    refreshToken: refreshTokenResult.token,
    expiresIn: parseJWTExpiration(accessTokenResult.token)
  }
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expired')
    }
    throw new Error('Invalid token')
  }
}

/**
 * Decode JWT token without verification
 */
export function decodeToken(token: string): JwtPayload | null {
  try {
    return jwt.decode(token) as JwtPayload
  } catch {
    return null
  }
}

/**
 * Get token expiration timestamp
 */
export function getTokenExpiration(token: string): number | null {
  try {
    const decoded = jwt.decode(token) as jwt.JwtPayload
    return decoded.exp || null
  } catch {
    return null
  }
}

/**
 * Check if token is expired
 */
export function isTokenExpired(token: string): boolean {
  const expiration = getTokenExpiration(token)
  if (!expiration) return true
  
  return Date.now() >= expiration * 1000
}

/**
 * Parse JWT expiration to seconds
 */
function parseJWTExpiration(token: string): number {
  try {
    const decoded = jwt.decode(token) as jwt.JwtPayload
    if (!decoded.exp || !decoded.iat) return 0
    return decoded.exp - decoded.iat
  } catch {
    return 0
  }
}
