/**
 * OAuth Authentication Service
 * Handles Google and GitHub OAuth authentication
 * Refactored to focus only on OAuth flow and use repository pattern
 */

import { userRepository } from '~~/server/services/user/user.dao'
import { tokenService } from '@@/server/services/auth/token.service'
import { logger } from '@@/server/utils/logger'
import type {
  UserProfileResponseData,
  OAuthProfile,
  OAuthProviderConfig,
  OAuthAuthResult,
  GitHubProfile,
  GoogleProfile,
  GitHubEmail
} from '@@/shared/types/auth'

// Create logger instance for OAuth service


/**
 * OAuth authentication service class
 * Handles OAuth authentication flows for Google and GitHub using repository pattern
 */
export class OAuthService {

  /**
   * Google OAuth configuration
   */
  private getGoogleConfig(): OAuthProviderConfig {
    return {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      userInfoUrl: 'https://www.googleapis.com/oauth2/v3/userinfo',
      scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile openid'
    }
  }

  /**
   * GitHub OAuth configuration
   */
  private getGitHubConfig(): OAuthProviderConfig {
    return {
      clientId: process.env.GITHUB_CLIENT_ID || '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
      authorizationUrl: 'https://github.com/login/oauth/authorize',
      tokenUrl: 'https://github.com/login/oauth/access_token',
      userInfoUrl: 'https://api.github.com/user',
      scope: 'user:email'
    }
  }

  private getRedirectUrl(provider: 'google' | 'github'): string {
    const siteDomain = process.env.SITE_DOMAIN
    if (!siteDomain) {
      throw new Error('Missing SITE_DOMAIN from .env')
    }

    const siteUrl = `${siteDomain}`
    const apiBaseUrl = process.env.NUXT_BASE_URL || ''
    return `${siteUrl}${apiBaseUrl}/api/auth/oauth/${provider}/callback`

  }

  /**
   * Generate OAuth authorization URL
   */
  getAuthorizationUrl(provider: 'google' | 'github', state?: string): string {
    const config = this.getProviderConfig(provider)
    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: this.getRedirectUrl(provider),
      response_type: 'code',
      scope: config.scope,
      state: state || this.generateState(),
      ...(provider === 'google' ? { access_type: 'offline', prompt: 'consent' } : {})
    })

    return `${config.authorizationUrl}?${params.toString()}`
  }

  /**
   * Get OAuth configuration for a provider
   */
  private getProviderConfig(provider: 'google' | 'github'): OAuthProviderConfig {
    return provider === 'google' ? this.getGoogleConfig() : this.getGitHubConfig()
  }

  /**
   * Handle OAuth callback with code
   */
  async handleOAuthCallback(
    provider: 'google' | 'github',
    code: string,
    state?: string
  ): Promise<OAuthAuthResult> {
    // Validate state if provided
    if (state && !this.validateState(state)) {
      throw new Error('Invalid state parameter')
    }

    // Authenticate with provider using generic flow
    return await this.authenticateWithProvider(provider, code)
  }

  /**
   * Generic OAuth authentication flow for any provider
   */
  private async authenticateWithProvider(provider: 'google' | 'github', code: string): Promise<OAuthAuthResult> {
    try {
      // Exchange code for access token
      const tokenResponse = await this.getAccessToken(provider, code)

      if (!tokenResponse.access_token) {
        throw new Error('Failed to exchange code for access token')
      }

      // Get user profile
      const profile = await this.getUserProfile(provider, tokenResponse.access_token)

      if (!profile) {
        throw new Error('Failed to get user profile')
      }

      // Find or create user
      const { user, isNewUser } = await this.findOrCreateUser(
        provider,
        profile.id,
        profile
      )

      // Update login stats for existing users
      if (!isNewUser) {
        await userRepository.updateLoginStats(user.id!)
      }

      return {
        user,
        isNewUser
      }
    } catch (error) {
      logger.error(`${provider} authentication error:`, error)
      throw error
    }
  }

  /**
   * Generic method to get OAuth access token for any provider
   */
  private async getAccessToken(provider: 'google' | 'github', code: string): Promise<any> {
    const config = this.getProviderConfig(provider)
    const redirectUri = this.getRedirectUrl(provider)
    const body = new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      grant_type: 'authorization_code',
      'redirect_uri': redirectUri

    })

    const response = await fetch(config.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body
    })

    if (!response.ok) {
      logger.error(`${provider} token exchange failed:`, await response.text())
      throw new Error('Failed to exchange code for token')
    }

    return await response.json()
  }

  /**
   * Generic method to get user profile for any provider
   */
  private async getUserProfile(provider: 'google' | 'github', accessToken: string): Promise<OAuthProfile | null> {
    const config = this.getProviderConfig(provider)

    const response = await fetch(config.userInfoUrl, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      }
    })

    if (!response.ok) {
      logger.error(`${provider} profile fetch failed:`, await response.text())
      return null
    }
    //logger.info(`${provider} profile response:`, await response.json())
    if (provider === 'google') {
      const data: GoogleProfile = await response.json()
      return {
        id: data.sub,
        email: data.email,
        name: data.name,
        avatar: data.picture
      }
    } else {
      const data: GitHubProfile = await response.json()
      logger.info('github user profile:', data)

      // GitHub may require additional request for email if primary email is not public
      let email = data.email
      if (!email) {
        const fetchedEmail = await this.getGitHubEmail(accessToken)
        email = fetchedEmail
      }

      return {
        id: data.id.toString(),
        email: email || '',
        name: data.name || data.login,
        avatar: data.avatar_url,
      }
    }
  }

  /**
   * Authenticate with GitHub OAuth (backward compatibility)
   */
  async authenticateWithGitHub(code: string): Promise<OAuthAuthResult> {
    return await this.authenticateWithProvider('github', code)
  }

  /**
   * Authenticate with Google OAuth (backward compatibility)
   */
  async authenticateWithGoogle(code: string): Promise<OAuthAuthResult> {
    return await this.authenticateWithProvider('google', code)
  }

  /**
   * Get GitHub user email (fallback if primary email is not public)
   */
  private async getGitHubEmail(accessToken: string): Promise<string | null> {
    try {
      const response = await fetch('https://api.github.com/user/emails', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json'
        }
      })

      if (!response.ok) return null

      const emails: GitHubEmail[] = await response.json()
      const primaryEmail = emails.find(email => email.primary && email.verified)

      return primaryEmail ? primaryEmail.email : null
    } catch (error) {
      logger.error('Error fetching GitHub email:', error)
      return null
    }
  }

  /**
   * Find or create user by OAuth account
   */
  private async findOrCreateUser(
    provider: string,
    providerAccountId: string,
    profile: OAuthProfile
  ): Promise<{ user: UserProfileResponseData; isNewUser: boolean }> {
    try {
      // Check if OAuth binding already exists
      const existingBinding = await userRepository.findOAuthBinding?.(provider, providerAccountId)

      if (existingBinding) {
        // Get user from binding
        const user = await userRepository.findById(existingBinding.userId)
        if (user) {
          return {
            user: userRepository.sanitizeForProfile(user),
            isNewUser: false
          }
        }
      }

      // Check if user exists with same email
      const existingUser = await userRepository.findByEmail(profile.email)

      if (existingUser) {
        // Create OAuth binding for existing user
        await userRepository.createOAuthBinding?.({
          userId: existingUser.id,
          provider,
          providerAccountId
        })

        return {
          user: userRepository.sanitizeForProfile(existingUser),
          isNewUser: false
        }
      }

      // Create new user
      const newUser = await userRepository.create({
        email: profile.email,
        nickname: profile.name || profile.email.split('@')[0],
        avatar: profile.avatar,
        source: provider,
        platform: 'web',
        status: 'active',
        loginCount: 1,
        lastLoginAt: new Date(),
        createdAt: new Date()
      })

      // Create OAuth binding for new user
      await userRepository.createOAuthBinding({
        userId: newUser.id,
        provider,
        providerAccountId
      })

      return {
        user: userRepository.sanitizeForProfile(newUser),
        isNewUser: true
      }
    } catch (error) {
      logger.error('Error finding or creating user:', error)
      throw error
    }
  }

  /**
   * Generate random state for OAuth security
   */
  private generateState(): string {
    return Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15)
  }

  /**
   * Validate OAuth state parameter
   */
  private validateState(state: string): boolean {
    // In a real application, you would validate the state against a stored value
    // For now, we'll just check if it's a non-empty string
    return !!(state && state.length > 0)
  }

  /**
   * Generate tokens for OAuth user
   */
  generateTokensForOAuth(user: UserProfileResponseData) {
    return tokenService.generateTokenPair(user.id!, user.email!, false)
  }
}

/**
 * Singleton instance of OAuthService
 */
export const oauthService = new OAuthService()
export default oauthService