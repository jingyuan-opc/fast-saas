/**
 * Order Utility
 * Generate unique order numbers with various formats
 */

/**
 * Generate a unique order number
 * Format: {timestamp}{random}
 * Example: 20251230144530ABC123
 *
 * @returns A unique order number string
 */
export function generateOrderNo(): string {
  // Get current timestamp in YYYYMMDDHHMMSS format
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')

  const timestamp = `${year}${month}${day}${hours}${minutes}${seconds}`

  // Generate random  string
  const random = Math.random().toString(36).substring(2, 10).toUpperCase()

  return `${timestamp}${random}`
}

/**
 * Generate a unique order number with prefix
 * Format: {prefix}_{timestamp}{random}
 * Example: ORD_20251230144530ABC123
 *
 * @param prefix - Order number prefix (e.g., 'ORD', 'SUB', 'CRD')
 * @returns A unique order number string with prefix
 */
export function generateOrderNoWithPrefix(prefix: string): string {
  return `${prefix}${generateOrderNo()}`
}

/**
 * Validate order number format
 * Order number should be alphanumeric, 14-20 characters
 *
 * @param orderNo - Order number to validate
 * @returns True if valid, false otherwise
 */
export function isValidOrderNo(orderNo: string): boolean {
  // Basic validation: alphanumeric, underscore and hyphen allowed
  // Length between 10 and 50 characters
  const regex = /^[A-Za-z0-9_-]{10,50}$/
  return regex.test(orderNo)
}
