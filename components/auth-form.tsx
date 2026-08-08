'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FormEvent, useEffect, useState } from 'react'
import { Check, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { DEMO_ACCOUNT, useAuth } from '@/components/auth-provider'

export function AuthForm({ mode }: { mode: 'login' | 'signup' | 'reset' }) {
  const router = useRouter()
  const { user, loading: authLoading, login, register } = useAuth()
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [demoFilled, setDemoFilled] = useState(false)

  useEffect(() => { if (!authLoading && user && mode !== 'reset') router.replace('/dashboard') }, [authLoading, mode, router, user])

  function fillDemo() {
    const email = document.querySelector<HTMLInputElement>('#email')
    const password = document.querySelector<HTMLInputElement>('#password')
    if (email && password) { email.value = DEMO_ACCOUNT.email; password.value = DEMO_ACCOUNT.password; setDemoFilled(true) }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setMessage(''); setLoading(true)
    const data = new FormData(e.currentTarget)
    if (mode === 'reset') { setLoading(false); setMessage('Link reset telah dikirim (simulasi).'); return }
    const email = String(data.get('email') || '')
    const password = String(data.get('password') || '')
    const result = mode === 'login'
      ? login(email, password)
      : register({ name: String(data.get('name') || ''), org: String(data.get('org') || ''), email, password })
    setLoading(false)
    if (!result.ok) { setError(result.error || 'Terjadi kesalahan.'); return }
    router.push('/dashboard'); router.refresh()
  }

  const copy = mode === 'signup' ? ['Buat akun baru', 'Gratis selamanya. Mulai dalam 2 menit.'] : mode === 'login' ? ['Selamat datang kembali', 'Masuk untuk melanjutkan pemantauan.'] : ['Atur ulang password', 'Kami akan mengirimkan tautan reset.']
  return <form onSubmit={submit} className="w-full max-w-md">
    <h1 className="text-3xl font-extrabold tracking-tight">{copy[0]}</h1><p className="mt-2 text-sm text-muted-foreground">{copy[1]}</p>
    {mode === 'login' && <div className="mt-6 rounded-2xl border border-primary/20 bg-secondary p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold text-primary">Akun demo siap digunakan</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{DEMO_ACCOUNT.email}<br/>{DEMO_ACCOUNT.password}</p></div><button type="button" onClick={fillDemo} className="pill pill-outline shrink-0 text-xs">{demoFilled && <Check size={14}/>}Isi otomatis</button></div></div>}
    <div className="mt-7 flex flex-col gap-5">
      {mode === 'signup' && <><Field label="Nama Lengkap" name="name" placeholder="Sari Dewi"/><Field label="Nama Posyandu / Puskesmas" name="org" placeholder="Posyandu Melati (opsional)" required={false}/></>}
      <Field label="Email" name="email" placeholder="sari@contoh.com" type="email"/>
      {mode !== 'reset' && <div><label className="mb-2 block text-sm font-semibold" htmlFor="password">Password</label><div className="flex items-center rounded-xl border border-border bg-muted/50 focus-within:border-primary"><input id="password" name="password" required minLength={6} type={show ? 'text' : 'password'} placeholder="Min. 6 karakter" className="h-12 min-w-0 flex-1 bg-transparent px-4 text-sm outline-none"/><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'} className="px-4 text-muted-foreground">{show ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></div>}
      {mode === 'login' && <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Sesi tersimpan hingga Anda keluar</span><Link href="/reset-password" className="font-semibold text-primary">Lupa password?</Link></div>}
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-center text-sm font-semibold text-destructive">{error}</p>}
      <button disabled={loading || authLoading} className="pill pill-primary h-12 w-full rounded-xl">{loading ? <LoaderCircle className="animate-spin" size={18}/> : mode === 'signup' ? 'Buat Akun' : mode === 'login' ? 'Masuk' : 'Kirim Link Reset'}</button>
      {message && <p className="rounded-xl bg-secondary p-3 text-center text-sm font-semibold text-primary">{message}</p>}
      <p className="text-center text-sm text-muted-foreground">{mode === 'signup' ? <>Sudah punya akun? <Link className="font-bold text-primary" href="/login">Masuk di sini</Link></> : mode === 'login' ? <>Belum punya akun? <Link className="font-bold text-primary" href="/signup">Daftar gratis</Link></> : <Link className="font-bold text-primary" href="/login">Kembali ke halaman masuk</Link>}</p>
      {mode === 'signup' && <p className="text-center text-xs leading-relaxed text-muted-foreground">Akun disimpan lokal pada browser ini dan tetap aktif sampai Anda keluar.</p>}
    </div>
  </form>
}

function Field({ label, name, placeholder, type = 'text', required = true }: { label: string; name: string; placeholder: string; type?: string; required?: boolean }) {
  return <div><label className="mb-2 block text-sm font-semibold" htmlFor={name}>{label}</label><input id={name} name={name} required={required} type={type} placeholder={placeholder} className="h-12 w-full rounded-xl border border-border bg-muted/50 px-4 text-sm outline-none focus:border-primary"/></div>
}
