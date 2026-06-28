import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useNuxtApp, navigateTo } from '#imports'
import type {  AuthResponseData, OAuthCallbackResponseData  } from '@@/shared/types/auth';
import  { UserProfileResponseData } from '@@/shared/types/auth';

export const useAuthStore = defineStore('auth', () => {
  // --- STATE ---
  const user = ref<UserProfileResponseData|null>({})
  const isAuthenticated = ref(false)

  // --- ACTIONS ---
  const { $api } = useNuxtApp()



  /**
   * Saves the session to the store and localStorage.
   */
  function saveSession(userData: UserProfileResponseData, tokens: AuthResponseData['tokens']) {
   
    user.value = userData
    isAuthenticated.value = true
    if (import.meta.client) {
     // localStorage.setItem('auth_user', JSON.stringify(normalized))
      localStorage.setItem('auth_token', tokens.accessToken)
      localStorage.setItem('auth_refresh_token', tokens.refreshToken)
      if ((tokens as any)?.expiresIn) {
        localStorage.setItem('auth_token_expires_at', (Date.now() + ((tokens as any).expiresIn * 1000)).toString())
      }
    }
  }

  /**
   * Clears the session from the store and localStorage.
   */
  function clearSession() {
    user.value = null
    isAuthenticated.value = false
    if (import.meta.client) {
      //localStorage.removeItem('auth_user')
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_refresh_token')
      localStorage.removeItem('auth_token_expires_at')
    }
  }

  /**
   * Attempts to refresh the session using the refresh token.
   */
  async function refreshSession() {
    if (import.meta.server) return
    const refreshToken = localStorage.getItem('auth_refresh_token')
    if (!refreshToken) {
      clearSession()
      return
    }
    try {
      const data = await $api.post<AuthResponseData>('/api/auth/refresh', { refreshToken }, { toast: false })
      saveSession(data.user, data.tokens)
    } catch (e) {
      clearSession()
    }
  }

  /**
   * Initializes auth state on app start.
   * If a token exists, fetch profile to hydrate Pinia. Falls back to refresh, otherwise clears session.
   */
  async function init() {
    console.log('init auth store')
    const token = localStorage.getItem('auth_token')
    //console.log('auth token', token)
    if (!token) {
      clearSession()
      return
    }

    // Try to fetch fresh profile using existing token
    try {
      await hydrateProfile()
    } catch (_) {
      // Maybe token expired, try refresh then retry profile once
      try {
        await refreshSession()

        //localStorage.setItem('auth_user', JSON.stringify(profile.user))
        return
      } catch {
        clearSession()
      }
    }
  }

  /**
   * Hydrate profile (e.g., to get avatar) when token is valid
   */
  async function hydrateProfile() {
    try {
      const profile = await $api.get<UserProfileResponseData>('/api/user/profile', { toast: false })
      user.value =profile
      isAuthenticated.value = true
      //localStorage.setItem('auth_user', JSON.stringify(profile.user))
    } catch {}
  }

  /**
   * Logs in the user.
   */
  async function login(email: string, password: string, options: { remember?: boolean } = {}) {
    const data = await $api.post<AuthResponseData>('/api/auth/login', {
      email,
      password,
      rememberMe: options.remember ?? false,
    })
    saveSession(data.user, data.tokens)
    // update profile details like avatar in background
    hydrateProfile()

    // 登录成功后检查是否有重定向路径
    if (import.meta.client) {
      // Set navigating flag to prevent middleware redirect loop
      sessionStorage.setItem('auth_navigating', 'true')

      const redirectPath = sessionStorage.getItem('auth_redirect')
      sessionStorage.removeItem('auth_redirect')
      console.log('redirectPath', redirectPath)
      if (redirectPath && redirectPath !== '/auth/login') {
        await navigateTo(redirectPath)
        return
      }

      await navigateTo('/profile')
    }

    // Clear navigating flag after a short delay
    setTimeout(() => {
      sessionStorage.removeItem('auth_navigating')
    }, 1000)
  }

  /**
   * Registers a new user.
   */
  async function register(payload: { email: string; password: string; code: string; nickname?: string }) {
    const data = await $api.post<AuthResponseData>('/api/auth/register', payload)
    saveSession(data.user, data.tokens)

    // 注册成功后检查是否有重定向路径
    if (import.meta.client) {
      const redirectPath = sessionStorage.getItem('auth_redirect')
      sessionStorage.removeItem('auth_redirect')

      if (redirectPath && redirectPath !== '/auth/login' && redirectPath !== '/auth/register') {
        await navigateTo(redirectPath)
        return
      }
    }
     await navigateTo('/profile')
  }

  /**
   * Logs out the user.
   */
  async function logout() {
    const refreshToken = localStorage.getItem('auth_refresh_token')
    if (refreshToken) {
      try {
        await $api.post('/api/auth/logout', { refreshToken }, { toast: false })
      } catch (e) { /* Ignore error */ }
    }
    clearSession()
    await navigateTo('/auth/login')
  }

  /**
   * Initiates OAuth login with Google.
   */
  async function loginWithGoogle() {
    try {
    
      // Get OAuth URL from API
      const response = await $api.get<OAuthAuthorizeResponseData>('/api/auth/oauth/google/authorize')

      // Navigate to OAuth provider
      window.location.href = response.authorizationUrl

    } catch (error: any) {
      console.error('Google OAuth login error:', error)
      throw error
    } finally {
      // Reset cursor

    }
  }

  /**
   * Initiates OAuth login with GitHub.
   */
  async function loginWithGitHub() {
    try {
     
      // Get OAuth URL from API
      const response = await $api.get<OAuthAuthorizeResponseData>('/api/auth/oauth/github/authorize')
      console.log('response', response)
      // Navigate to OAuth provider
      window.location.href = response.authorizationUrl

    } catch (error: any) {
      console.error('GitHub OAuth login error:', error)
      throw error
    } finally {
     
    }
  }

  /**
   * Handles OAuth callback from OAuth provider.
   * This is called from /auth/success page when user returns from OAuth provider.
   */
  async function handleOAuthCallback(token: string, provider: string) {
    // The token is already provided in the URL from OAuth callback
    // We need to get the full auth response by calling the token refresh endpoint
    // or directly set the token and fetch the user profile

    if (import.meta.client) {
      localStorage.setItem('auth_token', token)
    }

    try {
      // Fetch user profile with the token
      const profile = await $api.get<UserProfileResponseData>('/api/user/profile', { toast: false })

      // Create a mock tokens object for consistency
      const tokens = {
        accessToken: token,
        refreshToken: '', // OAuth doesn't provide a refresh token in this flow
        expiresIn: 0 // Will be updated if needed
      }

      saveSession(profile, tokens)

      // 登录成功后检查是否有重定向路径
      if (import.meta.client) {
        const redirectPath = sessionStorage.getItem('auth_redirect')
        sessionStorage.removeItem('auth_redirect')

        if (redirectPath && redirectPath !== '/auth/login') {
          await navigateTo(redirectPath)
          return
        }
      }

      // Navigate to profile page (default)
      await navigateTo('/profile')
    } catch (error) {
      // If the profile fetch fails, clear the session and redirect to login
      clearSession()
      await navigateTo('/auth/login')
    }
  }

  // --- RETURN ---
  return {
    user,
    isAuthenticated,
    init,
    hydrateProfile,
    login,
    register,
    logout,
    loginWithGoogle,
    loginWithGitHub,
    handleOAuthCallback,
    clearSession, // also exposing clear for direct use if needed
    saveSession,  // expose for internal reuse if needed
  }
})
