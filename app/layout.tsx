import type { Metadata, Viewport } from 'next'
import { Inter, Newsreader } from 'next/font/google'
import './globals.css'
import { PwaRegister } from '@/components/pwa-register'
import { RegisterSw } from '@/app/register-sw'
import { AuthProvider } from '@/components/auth-provider'
const inter=Inter({subsets:['latin'],variable:'--font-inter'})
const newsreader=Newsreader({subsets:['latin'],variable:'--font-newsreader'})
export const metadata:Metadata={title:{default:'SIGIZI — Tumbuh Sehat, Masa Depan Hebat',template:'%s | SIGIZI'},description:'PWA monitoring gizi dan deteksi dini risiko stunting berbasis IoT real-time.',manifest:'/manifest.json',icons:{icon:'/sigizi-new.png',apple:'/sigizi-new.png'}}
export const viewport:Viewport={themeColor:'#0c5b43',width:'device-width',initialScale:1,userScalable:true}
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="id" className="bg-background"><body className={`${inter.variable} ${newsreader.variable} font-sans antialiased`}><AuthProvider>{children}</AuthProvider><PwaRegister /><RegisterSw /></body></html>}
