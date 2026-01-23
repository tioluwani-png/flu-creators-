import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname

  // Skip middleware for auth and onboarding routes
  const isAuthRoute = path.startsWith('/auth/')
  const isOnboardingRoute = path.startsWith('/onboarding/')

  console.log('[Middleware]', {
    path,
    hasUser: !!user,
    isAuthRoute,
    isOnboardingRoute,
    shouldCheckRole: user && !isAuthRoute && !isOnboardingRoute
  })

  // If user is authenticated, check their role and redirect accordingly
  if (user && !isAuthRoute && !isOnboardingRoute) {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    console.log('[Middleware] Profile check:', {
      profile,
      profileError,
      hasRole: !!profile?.role
    })

    // Brand users trying to access creator routes
    if (profile?.role === 'brand') {
      if (path === '/dashboard' || path.startsWith('/campaigns/')) {
        console.log('[Middleware] Redirecting brand user from creator route to /brands/dashboard')
        return NextResponse.redirect(new URL('/brands/dashboard', request.url))
      }
    }

    // Creator users trying to access brand routes
    if (profile?.role === 'creator') {
      if (path.startsWith('/brands/')) {
        console.log('[Middleware] Redirecting creator user from brand route to /dashboard')
        return NextResponse.redirect(new URL('/dashboard', request.url))
      }
    }

    // Redirect to role selection if role is not set
    if (!profile?.role) {
      console.log('[Middleware] No role found, redirecting to /onboarding/role-select')
      return NextResponse.redirect(new URL('/onboarding/role-select', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
