'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useVoicy } from '@/lib/store'
import type { Role } from '@/lib/types'

const ROLE_HOME: Record<Role, string> = {
  'platform-admin': '/platform',
  admin: '/app',
  customer: '/demo',
}

/**
 * Client-side route guard for the prototype. It keeps the three experiences separate,
 * but it is not a security boundary: a real backend must authorize every request.
 */
export function useRoleGuard(allowed: Role[]) {
  const { ready, user } = useVoicy()
  const router = useRouter()
  const key = allowed.join(',')

  useEffect(() => {
    if (!ready) return
    if (!user || !user.active) {
      router.replace('/login')
      return
    }
    if (!key.split(',').includes(user.role)) {
      router.replace(ROLE_HOME[user.role])
    }
  }, [ready, user, router, key])

  const authorized = ready && !!user && user.active && allowed.includes(user.role)
  return { authorized, ready, user }
}
