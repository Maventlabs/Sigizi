import Link from 'next/link'
import {Logo} from '@/components/logo'
export default function NotFound(){return <main className="soft-grid grid min-h-screen place-items-center p-6 text-center"><div><div className="mb-10 flex justify-center"><Logo/></div><p className="font-serif text-8xl text-primary">404</p><h1 className="mt-4 text-3xl font-bold">Halaman tidak ditemukan</h1><p className="mt-3 text-muted-foreground">Tautan mungkin berubah atau sudah tidak tersedia.</p><Link href="/" className="pill pill-primary mt-7">Kembali ke beranda</Link></div></main>}
