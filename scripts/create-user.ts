/**
 * Create User Script
 * Creates a new user in the database with hashed password
 *
 * Usage:
 *   pnpm tsx scripts/create-user.ts <email> <password> [nickname]
 *
 * Examples:
 *   pnpm tsx scripts/create-user.ts user@example.com password123
 *   pnpm tsx scripts/create-user.ts user@example.com password123 "John Doe"
 */

import { db } from '~~/server/database/client'
import { users } from '~~/server/database/schema/schema'
import { hashPassword } from '~~/server/utils/crypto'


/**
 * Parse command line arguments
 */
function parseArgs(): { email: string; password: string; nickname?: string } {
  const args = process.argv.slice(2)

  if (args.length < 2) {
    console.error('Usage: pnpm tsx scripts/create-user.ts <email> <password> [nickname]')
    process.exit(1)
  }

  const [email, password, nickname] = args

  return { email, password, nickname }
}

/**
 * Create a new user
 */
async function createUser() {
  try {
    const { email, password, nickname } = parseArgs()

    console.log('Creating user...')
    console.log('Email:', email)
    console.log('Password:', password)
    console.log('Nickname:', nickname || '')

    // Hash the password using the same method as auth service
    const hashedPassword = await hashPassword(password)
    console.log('Password hashed successfully')

    // Insert user into database
    const [result] = await db.insert(users).values({
      email,
      password: hashedPassword,
      nickname: nickname || email,
      emailVerified: 'active', // Auto-verify for manual creation
      source: 'script', // Direct registration
      platform: null,
      lastLoginAt: new Date(),
      loginCount: 1,
      status: 'active', // Active status
      createdAt: new Date(),
      updatedAt: new Date()
    }).$returningId()
    console.log('New User Id:', result.id)

    console.log('✓ User created successfully!')
    console.log('  Email:', email)
    console.log('  Nickname:', nickname || 'null')
    console.log('  Status: active')
    console.log('  Email Verified: active')

    process.exit(0)
  } catch (error) {
    console.error('✗ Error creating user:', error)
    process.exit(1)
  }
}

// Execute the script
createUser()
