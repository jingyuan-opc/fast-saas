/**
 * Formatting utilities for dates, currencies, and numbers
 * Used across both frontend and backend
 */
/**
 * Format date to a user-friendly string
 * @param date Date object or string
 * @param includeTime Whether to include time in the output
 * @returns Formatted date string
 */
export const formatDate = (date?: Date | string | null, includeTime: boolean = true): string => {
  if (!date) return '-'
  const d = new Date(date)

  // Check if date is valid
  if (isNaN(d.getTime())) return '-'

  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }
  if (!includeTime) return d.toLocaleDateString()

  options.hour = '2-digit'
  options.minute = '2-digit'

  return d.toLocaleTimeString([],options)
}



/**
 * Get currency symbol for a given currency code
 * @param currency Currency code (e.g., 'USD', 'CNY')
 * @returns Currency symbol
 */
export const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CNY: '¥',
    CAD: 'C$',
    AUD: 'A$',
    CHF: 'CHF'
  }

  return symbols[currency.toUpperCase()] || currency
}

/**
 * Format amount with optional sign
 * @param amount Amount to format
 * @param includeSign Whether to include sign for positive numbers
 * @param locale Locale to use for formatting
 * @returns Formatted amount string
 */
export const formatAmount = (amount: number, includeSign: boolean = false, locale: string = 'zh-CN'): string => {
  const sign = includeSign && amount >= 0 ? '+' : ''
  return `${sign}${amount.toLocaleString(locale)}`
}

/**
 * Format currency amount with symbol
 * @param amount Amount to format
 * @param currency Currency code
 * @param locale Locale to use for formatting
 * @returns Formatted currency string
 */
export const formatCurrency = (amount: number, currency: string, locale: string = 'zh-CN'): string => {
  const symbol = getCurrencySymbol(currency)
  return `${symbol}${amount.toLocaleString(locale)}`
}

/**
 * Format number with thousand separators
 * @param num Number to format
 * @param locale Locale to use for formatting
 * @returns Formatted number string
 */
export const formatNumber = (num: number | string | null, locale: string = 'zh-CN'): string => {
  if (num === null || num === undefined) return '0'
  const number = typeof num === 'string' ? parseFloat(num) : num
  return number.toLocaleString(locale)
}
