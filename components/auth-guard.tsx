'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth-provider'

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()
  useEffect(() => { if (!loading && !user) router.replace('/login') }, [loading, router, user])
  if (loading || !user) return <main className="grid min-h-screen place-items-center bg-muted"><div className="flex items-center gap-3 text-sm font-semibold text-muted-foreground"><span className="status-dot"/>Memeriksa sesi...</div></main>
  return children
}
