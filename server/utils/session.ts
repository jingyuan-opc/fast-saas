/**
 * User Session Utilities
 * Functions to extract user information from request context
 */

import type { H3Event } from 'h3'

/**
 * Get user from session context
 * Returns user information if authenticated, null otherwise
 */
export async function getUserFromSession(event: H3Event): Promise<{ id: number; email: string }> {
      return event.context.user
}