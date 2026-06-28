import { randomBytes, createHash, scrypt, timingSafeEqual } from 'crypto'

// Password hashing options using scrypt
const HASH_OPTIONS = {
  N: 16384, // CPU/memory cost parameter
  r: 8,     // block size parameter
  p: 1,     // parallelization parameter
  keylen: 64, // derived key length
  saltlen: 32 // salt length
}

/**
 * Hash password using scrypt algorithm
 */
export async function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      // Generate random salt
      const salt = randomBytes(HASH_OPTIONS.saltlen)

      // Derive key using scrypt with promise wrapper
      scrypt(password, salt, HASH_OPTIONS.keylen, (err, derivedKey) => {
        if (err) {
          reject(new Error('Failed to hash password'))
          return
        }

        // Combine salt and derived key, and encode as hex
        // Format: $scrypt$N$r$p$keylen$salt$hash
        const saltHex = salt.toString('hex')
        const hashHex = derivedKey.toString('hex')
        const fullHash = `$scrypt$${HASH_OPTIONS.N}$${HASH_OPTIONS.r}$${HASH_OPTIONS.p}$${HASH_OPTIONS.keylen}$${saltHex}$${hashHex}`

        resolve(fullHash)
      })
    } catch (error) {
      reject(new Error('Failed to hash password'))
    }
  })
}

/**
 * Verify password against scrypt hash
 */
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      // Parse the hash format: $scrypt$N$r$p$keylen$salt$hash
      const parts = hash.split('$')
      if (parts.length !== 8 || parts[1] !== 'scrypt') {
        resolve(false)
        return
      }

      const N = parseInt(parts[2])
      const r = parseInt(parts[3])
      const p = parseInt(parts[4])
      const keylen = parseInt(parts[5])
      const salt = Buffer.from(parts[6], 'hex')
      const originalHash = Buffer.from(parts[7], 'hex')

      // Derive key using the same parameters
      scrypt(password, salt, keylen, (err, derivedKey) => {
        if (err) {
          resolve(false)
          return
        }

        // Use timing-safe comparison to prevent timing attacks
        const result = timingSafeEqual(derivedKey, originalHash)
        resolve(result)
      })
    } catch (error) {
      console.error('Password verification error:', error)
      resolve(false)
    }
  })
}


/**
 * Generate random token with specified length containing only letters and numbers
 */
export function generateRandomToken(length: number = 32): string {
  // Define character set: uppercase letters, lowercase letters, and digits
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  
  // Generate enough random bytes
  const bytes = randomBytes(length)
  
  // Convert each byte to an index in the charset and select the corresponding character
  return Array.from(bytes, byte => charset[byte % charset.length]).join('')
}

/**
 * Generate verification token with expiration
 */
export function generateVerificationToken(): string {
  return generateRandomToken(6)

  
}


/**
 * Hash sensitive data (for non-password use)
 */
export function hashData(data: string): string {
  return createHash('sha256').update(data).digest('hex')
}

/**
 * Generate secure random string
 */
export function generateSecureRandomString(length: number = 32): string {
  return randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length)
}

/**
 * Check if password needs rehashing (for future migrations)
 */
export function needsRehash(passwordHash: string): boolean {
  // Parse the hash format: $scrypt$N$r$p$keylen$salt$hash
  const parts = passwordHash.split('$')
  if (parts.length !== 8 || parts[1] !== 'scrypt') {
    // Not a scrypt hash, needs rehashing
    return true
  }

  try {
    const N = parseInt(parts[2])
    const r = parseInt(parts[3])
    const p = parseInt(parts[4])
    const keylen = parseInt(parts[5])

    // Check if any of the parameters differ from current defaults
    return (
      N !== HASH_OPTIONS.N ||
      r !== HASH_OPTIONS.r ||
      p !== HASH_OPTIONS.p ||
      keylen !== HASH_OPTIONS.keylen
    )
  } catch (error) {
    // If we can't parse the hash, it probably needs rehashing
    return true
  }
}
