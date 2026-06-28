/**
 * Authentication middleware
 * Protects routes that require authentication
 */

export default defineNuxtRouteMiddleware((to, from) => {
  // Simple auth check using localStorage
  const token = import.meta.server ? null : localStorage.getItem('auth_token')
  const isAuthenticated = !!token

  // List of public routes that don't require authentication
  const publicRoutes = [
    '/',
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/about', '/pricing', '/privacy', '/sales', '/terms'
  ]
  // if (true) {
  //   return
  // }

  // If route is public, allow access
  if (publicRoutes.includes(to.path)) {
    return
  }

  if (import.meta.client && !isAuthenticated) {
    // Redirect to login with return URL
    return navigateTo(`/auth/login`)
  }

  // If user is authenticated but trying to access auth pages, redirect to profile
  // Skip this check if we navigation is already happening (from login redirect)
  const isNavigating = import.meta.client ? sessionStorage.getItem('auth_navigating') === 'true' : false

  if (import.meta.client && isAuthenticated && to.path.startsWith('/auth/') && !isNavigating) {
    return navigateTo('/profile')
  }
})