import { z } from 'zod'

// User source types
export enum UserSource {
  DIRECT = 'direct',
  GOOGLE = 'google',
  GITHUB = 'github'
}

// User status types
export enum UserStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  DELETED = 'deleted'
}


// JWT Payload
export class JwtPayload {
  userId: string
  email: string
  iat?: number
  exp?: number

  constructor(data: Partial<JwtPayload> = {}) {
    this.userId = data.userId ?? ''
    this.email = data.email ?? ''
    if (data.iat !== undefined) this.iat = data.iat
    if (data.exp !== undefined) this.exp = data.exp
  }
}

// Auth Response Data
export class AuthResponseData {
  user: UserProfileResponseData
  tokens: {
    accessToken: string
    refreshToken: string
    expiresIn: number
  }
  lockedUntil?: string

  constructor(user: UserProfileResponseData, tokens: { accessToken: string; refreshToken: string; expiresIn: number }, lockedUntil?: string) {
    this.user = user
    this.tokens = tokens
    this.lockedUntil = lockedUntil
  }
}

// User Profile Response Data
export class UserProfileResponseData {
    id?: number
    email?: string
    nickname?: string
    status?: string
    source?: string
    avatar?: string
    createdAt?: string
    lastLoginAt?: string

  
}

// User Class
export class User {
  id: number
  email: string
  password?: string
  nickname?: string
  avatar?: string
  emailVerified: string
  source: UserSource
  platform?: string
  lastLoginAt?: Date
  loginCount: number
  status: UserStatus
  createdAt: Date
  updatedAt: Date

  constructor(data: Partial<User> = {}) {
    this.id = data.id ?? 0
    this.email = data.email ?? ''
    if (data.password !== undefined) this.password = data.password
    if (data.nickname !== undefined) this.nickname = data.nickname
    if (data.avatar !== undefined) this.avatar = data.avatar
    this.emailVerified = data.emailVerified ?? 'inactive'
    this.source = data.source ?? UserSource.DIRECT
    if (data.platform !== undefined) this.platform = data.platform
    if (data.lastLoginAt !== undefined) this.lastLoginAt = data.lastLoginAt
    this.loginCount = data.loginCount ?? 0
    this.status = data.status ?? UserStatus.PENDING
    this.createdAt = data.createdAt ?? new Date()
    this.updatedAt = data.updatedAt ?? new Date()
  }
}

// User Input for creation
export class UserCreateInput {
  email: string
  password?: string
  nickname?: string
  source?: UserSource
  platform?: string

  constructor(data: Partial<UserCreateInput> = {}) {
    this.email = data.email ?? ''
    if (data.password !== undefined) this.password = data.password
    if (data.nickname !== undefined) this.nickname = data.nickname
    if (data.source !== undefined) this.source = data.source
    if (data.platform !== undefined) this.platform = data.platform
  }
}

// User profile update
export class UserUpdateInput {
  nickname?: string
  avatar?: string

  constructor(data: Partial<UserUpdateInput> = {}) {
    if (data.nickname !== undefined) this.nickname = data.nickname
    if (data.avatar !== undefined) this.avatar = data.avatar
  }
}

// User login input
export class UserLoginInput {
  email: string
  password: string
  rememberMe?: boolean

  constructor(data: Partial<UserLoginInput> = {}) {
    this.email = data.email ?? ''
    this.password = data.password ?? ''
    if (data.rememberMe !== undefined) this.rememberMe = data.rememberMe
  }
}

// OAuth user data
export class OAuthUserData {
  email: string
  provider: UserSource
  providerId: string
  nickname?: string

  constructor(data: Partial<OAuthUserData> = {}) {
    this.email = data.email ?? ''
    this.provider = data.provider ?? UserSource.DIRECT
    this.providerId = data.providerId ?? ''
    if (data.nickname !== undefined) this.nickname = data.nickname
  }
}

// Validation schemas
export const userSchemas = {
  create: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    nickname: z.string().min(2, 'Nickname must be at least 2 characters').max(50).optional(),
    source: z.nativeEnum(UserSource).default(UserSource.DIRECT)
  }),
  
  login: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(1, 'Password is required'),
    rememberMe: z.boolean().optional()
  }),
  
  update: z.object({
    nickname: z.string().min(2, 'Nickname must be at least 2 characters').max(50).optional()
  })
}

// Account (OAuth) Class
export class Account {
  id: number
  userId: number
  provider: UserSource
  providerId: string
  createdAt: Date
  updatedAt: Date

  constructor(data: Partial<Account> = {}) {
    this.id = data.id ?? 0
    this.userId = data.userId ?? 0
    this.provider = data.provider ?? UserSource.DIRECT
    this.providerId = data.providerId ?? ''
    this.createdAt = data.createdAt ?? new Date()
    this.updatedAt = data.updatedAt ?? new Date()
  }
}

// Verification Token Class
export class VerificationToken {
  id: number
  userId: number
  token: string
  type: 'email_verification' | 'password_reset'
  expiresAt: Date
  createdAt: Date

  constructor(data: Partial<VerificationToken> = {}) {
    this.id = data.id ?? 0
    this.userId = data.userId ?? 0
    this.token = data.token ?? ''
    this.type = data.type ?? 'email_verification'
    this.expiresAt = data.expiresAt ?? new Date()
    this.createdAt = data.createdAt ?? new Date()
  }
}

// Password Change Response Data
export class PasswordChangeResponseData {
  success: boolean
  message: string

  constructor(data: Partial<PasswordChangeResponseData> = {}) {
    this.success = data.success ?? false
    this.message = data.message ?? ''
  }
}

// Logout Response Data
export class LogoutResponseData {
  success: boolean
  message: string

  constructor(data: Partial<LogoutResponseData> = {}) {
    this.success = data.success ?? false
    this.message = data.message ?? ''
  }
}

// Token Refresh Response Data
export class TokenRefreshResponseData {
  user: {
    id: number
    email: string
    nickname?: string
    avatar?: string
    status: string
    source?: string
    emailVerifiedAt?: string
    createdAt?: string
    updatedAt?: string
  }
  tokens: {
    accessToken: string
    refreshToken: string
    expiresIn: number
  }

  constructor(data: Partial<TokenRefreshResponseData> = {}) {
    this.user = data.user ?? {
      id: 0,
      email: '',
      status: ''
    }
    this.tokens = data.tokens ?? {
      accessToken: '',
      refreshToken: '',
      expiresIn: 0
    }
  }
}


// OAuth Auth Result Data
export class OAuthAuthResultData {
  user: {
    id: number
    email: string
    nickname?: string
    avatar?: string
    status: string
    source: string
    emailVerifiedAt?: string
    createdAt: string
    updatedAt: string
  }
  isNewUser: boolean

  constructor(data: Partial<OAuthAuthResultData> = {}) {
    this.user = data.user ?? {
      id: 0,
      email: '',
      status: '',
      source: '',
      createdAt: '',
      updatedAt: ''
    }
    this.isNewUser = data.isNewUser ?? false
  }
}

// OAuth Callback Success Response Data
export class OAuthCallbackResponseData {
  user?: UserProfileResponseData
  tokens?: {
    accessToken: string
    refreshToken: string
    expiresIn: number
  }
  isNewUser: boolean=false

}

// Avatar Update Response Data
export class AvatarUpdateResponseData {
  success: boolean
  avatar: string

  constructor(data: Partial<AvatarUpdateResponseData> = {}) {
    this.success = data.success ?? false
    this.avatar = data.avatar ?? ''
  }
}

// OAuth Authorization URL Response Data
export class OAuthAuthorizeResponseData {
  authorizationUrl: string

  constructor(data: Partial<OAuthAuthorizeResponseData> = {}) {
    this.authorizationUrl = data.authorizationUrl ?? ''
  }
}

// Forgot Password Request Data
export class ForgotPasswordRequestData {
  email: string

  constructor(data: Partial<ForgotPasswordRequestData> = {}) {
    this.email = data.email ?? ''
  }
}

// Verify Code Request Data
export class VerifyCodeRequestData {
  email: string
  code: string

  constructor(data: Partial<VerifyCodeRequestData> = {}) {
    this.email = data.email ?? ''
    this.code = data.code ?? ''
  }
}

// Reset Password Request Data
export class ResetPasswordRequestData {
  email: string
  code: string
  newPassword: string
  confirmPassword: string

  constructor(data: Partial<ResetPasswordRequestData> = {}) {
    this.email = data.email ?? ''
    this.code = data.code ?? ''
    this.newPassword = data.newPassword ?? ''
    this.confirmPassword = data.confirmPassword ?? ''
  }
}

// Verify Code Response Data
export class VerifyCodeResponseData {
  success: boolean
  message: string

  constructor(data: Partial<VerifyCodeResponseData> = {}) {
    this.success = data.success ?? false
    this.message = data.message ?? ''
  }
}

// OAuth Profile Interface
export interface OAuthProfile {
  id: string
  email: string
  name?: string
  avatar?: string

}

// OAuth Provider Configuration
export interface OAuthProviderConfig {
  clientId: string
  clientSecret: string
  authorizationUrl: string
  tokenUrl: string
  userInfoUrl: string
  scope: string
}

// OAuth Authentication Result
export interface OAuthAuthResult {
  user: UserProfileResponseData
  isNewUser: boolean
  tokens?: {
    accessToken: string
    refreshToken: string
    expiresIn: number
  }
}

// OAuth Profile Data (for GitHub response)
export interface GitHubProfile {
  id: number
  email: string | null
  name: string | null
  login: string
  avatar_url?: string
}

// OAuth Profile Data (for Google response)
export interface GoogleProfile {
  sub: string
  email: string
  name?: string
  picture?: string
  email_verified: boolean
}

// GitHub Email Response
export interface GitHubEmail {
  email: string
  primary: boolean
  verified: boolean
  visibility: string | null
}