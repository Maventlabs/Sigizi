'use client'

import Link from 'next/link'
import { ArrowRight, LogOut } from 'lucide-react'
import { Logo } from '@/components/logo'
import { useAuth } from '@/components/auth-provider'

export function LandingHeader() {
  const { user, loading, logout } = useAuth()
  return <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl">
    <div className="container-page flex h-20 items-center justify-between gap-4">
      <Logo />
      <nav className="desktop-only flex items-center gap-8 text-sm font-semibold"><a href="#fitur">Fitur</a><a href="#tentang">Tentang</a><a href="#harga">Harga</a><a href="#kontak">Kontak</a></nav>
      {!loading && user ? <div className="flex items-center gap-2"><span className="hidden text-sm text-muted-foreground sm:block">Halo, <b className="text-foreground">{user.name.split(' ')[0]}</b></span><Link className="pill pill-primary" href="/dashboard">Dashboard <ArrowRight size={16}/></Link><button onClick={logout} className="pill pill-outline" aria-label="Keluar"><LogOut size={16}/><span className="hidden sm:inline">Keluar</span></button></div> : <Link className="pill pill-primary" href="/login">Masuk <ArrowRight size={16}/></Link>}
    </div>
  </header>
}
