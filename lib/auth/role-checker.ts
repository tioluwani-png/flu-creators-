import { createBrowserClient } from '@/lib/supabase/client'

export type UserRole = 'creator' | 'brand' | null

export interface RoleCheckResult {
  hasRole: boolean
  role: UserRole
  needsRoleSelection: boolean
  redirectPath: string | null
}

/**
 * Checks if the current user has a role assigned
 * Returns redirect path if needed
 */
export async function checkUserRole(): Promise<RoleCheckResult> {
  const supabase = createBrowserClient()
  console.log('[Role Checker] Access')
  try {

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser("eyJhbGciOiJFUzI1NiIsImtpZCI6Ijk4YTI5YzkwLTMwMmItNDMzZS1hMWUzLTEwMDIzZmZiNWIyYSIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL29rdm9pdHhhcnhxa2JlYWR3c2Z0LnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiI3YTk3MjcwMC0yZDZhLTQyNDMtOTdkZi1kMDJmMTI0NzE4MTMiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzY5NTkyNDgwLCJpYXQiOjE3Njk1ODg4ODAsImVtYWlsIjoiIiwicGhvbmUiOiIyMzQ4MTA5MDg2MDQ1IiwiYXBwX21ldGFkYXRhIjp7InByb3ZpZGVyIjoicGhvbmUiLCJwcm92aWRlcnMiOlsicGhvbmUiXX0sInVzZXJfbWV0YWRhdGEiOnsiZW1haWxfdmVyaWZpZWQiOmZhbHNlLCJwaG9uZV92ZXJpZmllZCI6ZmFsc2UsInN1YiI6IjdhOTcyNzAwLTJkNmEtNDI0My05N2RmLWQwMmYxMjQ3MTgxMyJ9LCJyb2xlIjoiYXV0aGVudGljYXRlZCIsImFhbCI6ImFhbDEiLCJhbXIiOlt7Im1ldGhvZCI6Im90cCIsInRpbWVzdGFtcCI6MTc2OTU4ODg4MH1dLCJzZXNzaW9uX2lkIjoiMDg1MjgxYWItNGM0MC00OWE5LTlkMGYtMmNkYmQ4YmU5ZjAzIiwiaXNfYW5vbnltb3VzIjpmYWxzZX0.UwK66w51B7vHB7NxjeAk3Hqv6kfuMHycu2wbhcN0_sohIEMQ8c-Ev8uQpQffTtoh1y52OowicuKMaBYWPLZgHw")

    console.log('[Role Checker] Verify Response:', {
      hasUser: !!user,
      error: userError,
      user: user
    })
    if (userError || !user) {

      return {
        hasRole: false,
        role: null,
        needsRoleSelection: false,
        redirectPath: '/auth/login'
      }
    }

    console.log('[Role Checker] Checking role for user:', user!.id)

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user!.id)
      .single()

    if (profileError) {
      console.error('[Role Checker] Error fetching profile:', profileError)

      // If profile doesn't exist, create it
      if (profileError!.code === 'PGRST116') {
        console.log('[Role Checker] Profile not found, creating...')

        const { error: createError } = await supabase
          .from('profiles')
          .insert({
            id: user!.id,
            username: `user_${user!.id.substring(0, 8)}`,
            role: null
          })

        if (createError) {
          console.error('[Role Checker] Error creating profile:', createError)
        }

        return {
          hasRole: false,
          role: null,
          needsRoleSelection: true,
          redirectPath: '/onboarding/role-select'
        }
      }

      return {
        hasRole: false,
        role: null,
        needsRoleSelection: true,
        redirectPath: '/onboarding/role-select'
      }
    }

    // Check if role is set
    if (!profile?.role) {
      console.log('[Role Checker] No role found, needs selection')
      return {
        hasRole: false,
        role: null,
        needsRoleSelection: true,
        redirectPath: '/onboarding/role-select'
      }
    }

    console.log('[Role Checker] ✓ User has role:', profile.role)

    // Determine dashboard path based on role
    const dashboardPath = profile.role === 'brand'
      ? '/brands/dashboard'
      : '/dashboard'

    return {
      hasRole: true,
      role: profile.role as UserRole,
      needsRoleSelection: false,
      redirectPath: dashboardPath
    }

  } catch (error) {
    console.error('[Role Checker] Unexpected error:', error)
    return {
      hasRole: false,
      role: null,
      needsRoleSelection: false,
      redirectPath: '/auth/login'
    }
  }
}

/**
 * Updates the user's role in the database
 */
export async function updateUserRole(role: 'creator' | 'brand'): Promise<{
  success: boolean
  error?: string
}> {
  const supabase = createBrowserClient()

  try {
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return {
        success: false,
        error: 'Not authenticated'
      }
    }

    console.log('[Role Checker] Updating role to:', role, 'for user:', user.id)

    // Update the role
    const { error: updateError, data } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', user.id)
      .select()

    if (updateError) {
      console.error('[Role Checker] Update error:', updateError)
      return {
        success: false,
        error: updateError.message
      }
    }

    if (!data || data.length === 0) {
      // Profile might not exist, try to create it
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          username: `user_${user.id.substring(0, 8)}`,
          role
        })

      if (insertError) {
        console.error('[Role Checker] Insert error:', insertError)
        return {
          success: false,
          error: insertError.message
        }
      }
    }

    console.log('[Role Checker] ✓ Role updated successfully')

    return {
      success: true
    }

  } catch (error) {
    console.error('[Role Checker] Unexpected error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

/**
 * Gets the user's current role
 */
export async function getUserRole(): Promise<UserRole> {
  const supabase = createBrowserClient()

  try {
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return null
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    return profile?.role as UserRole || null

  } catch (error) {
    console.error('[Role Checker] Error getting role:', error)
    return null
  }
}

/**
 * Ensures user has a role, redirects to selection if not
 * Use this in page components that require authentication
 */
export async function requireRole(router: any): Promise<UserRole | null> {
  const result = await checkUserRole()

  if (result.redirectPath && result.redirectPath !== '/onboarding/role-select') {
    router.push(result.redirectPath)
    return null
  }

  if (result.needsRoleSelection) {
    router.push('/onboarding/role-select')
    return null
  }

  return result.role
}
