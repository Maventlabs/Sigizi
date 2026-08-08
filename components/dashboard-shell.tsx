'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Bell,
  ChartNoAxesCombined,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Users,
  Wifi,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Logo } from './logo'
import { useAuth } from './auth-provider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

const nav = [
  ['Overview', '/dashboard', LayoutDashboard],
  ['Children Management', '/dashboard/children', Users],
  ['Monitoring Real-Time', '/dashboard/monitoring', Wifi],
  ['Analytics', '/dashboard/analytics', ChartNoAxesCombined],
  ['Laporan', '/dashboard/laporan', FileSpreadsheet],
  ['Settings', '/dashboard/settings', Settings],
] as const

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()
  const initials = user?.name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase() || 'SI'
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const sidebarContent = (mobile = false) => (
    <>
      <div className={`flex h-20 items-center border-b border-white/10 ${collapsed && !mobile ? 'justify-center px-3' : 'justify-between px-6'}`}>
        <Logo dark compact={collapsed && !mobile} />
        {mobile ? (
          <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Tutup menu">
            <X size={20} />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((value) => !value)}
            className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label={collapsed ? 'Perbesar sidebar' : 'Kecilkan sidebar'}
            title={collapsed ? 'Perbesar sidebar' : 'Kecilkan sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
        )}
      </div>
      <nav className="flex flex-1 flex-col gap-2 p-4" aria-label="Navigasi dashboard">
        {nav.map(([name, href, Icon]) => {
          const active = href === '/dashboard' ? path === href : path.startsWith(href)
          return (
            <Link
              onClick={() => setMobileOpen(false)}
              key={href}
              href={href}
              title={collapsed && !mobile ? name : undefined}
              aria-label={name}
              className={`flex items-center rounded-xl py-3 text-sm font-semibold ${collapsed && !mobile ? 'justify-center px-3' : 'gap-3 px-4'} ${active ? 'bg-white text-primary' : 'text-white/65 hover:bg-white/10 hover:text-white'}`}
            >
              <Icon size={19} className="shrink-0" />
              {(!collapsed || mobile) && <span className="truncate">{name}</span>}
            </Link>
          )
        })}
      </nav>
      <div className={`m-4 rounded-2xl bg-white/10 ${collapsed && !mobile ? 'p-3' : 'p-4'}`}>
        <div className={`flex items-center text-sm font-bold ${collapsed && !mobile ? 'justify-center' : 'gap-2'}`} title="MQTT siap">
          <span className="status-dot" />
          {(!collapsed || mobile) && 'MQTT siap'}
        </div>
        {(!collapsed || mobile) && <p className="mt-2 text-xs text-white/50">Buka Settings untuk menghubungkan alat.</p>}
      </div>

    </>
  )

  return (
    <div className="min-h-screen bg-muted">
      <aside className={`fixed inset-y-0 left-0 hidden flex-col bg-[#0d2a21] text-white transition-[width] duration-300 lg:flex ${collapsed ? 'w-20' : 'w-64'}`}>
        {sidebarContent()}
      </aside>
      {mobileOpen && <aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#0d2a21] text-white lg:hidden">{sidebarContent(true)}</aside>}
      <div className={`transition-[padding] duration-300 ${collapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-30 flex h-20 items-center gap-4 border-b border-border bg-card/90 px-5 backdrop-blur-xl md:px-8">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 lg:hidden" aria-label="Buka menu"><Menu /></button>
          <div className="hidden max-w-md flex-1 items-center gap-3 rounded-xl bg-muted px-4 md:flex">
            <Search size={18} className="text-muted-foreground" />
            <input aria-label="Cari data" placeholder="Cari anak, laporan, atau pengukuran..." className="h-11 w-full bg-transparent text-sm outline-none" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full bg-secondary px-3 py-2 text-xs font-bold text-primary sm:flex"><span className="status-dot" /> Sistem aktif</span>
            <button className="grid size-10 place-items-center rounded-xl border border-border bg-card" aria-label="Notifikasi"><Bell size={18} /></button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="grid size-10 place-items-center rounded-full bg-primary text-sm font-bold text-white" aria-label={`Menu akun ${user?.name ?? ''}`} title={user?.name}>{initials}</button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-foreground">{user?.name ?? 'Pengguna'}</span>
                    <span className="truncate text-xs font-normal text-muted-foreground">{user?.email}</span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    logout()
                    router.push('/')
                  }}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="p-5 md:p-8">{children}</main>
      </div>
    </div>
  )
}
