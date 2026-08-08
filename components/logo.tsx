import Image from 'next/image'
import Link from 'next/link'
export function Logo({dark=false,compact=false}:{dark?:boolean;compact?:boolean}){return <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight"><span className={`grid size-9 place-items-center overflow-hidden rounded-xl ${dark?'bg-white/10':'bg-primary'}`}><Image src="/sigizi-new.png" alt="Logo SIGIZI" width={36} height={36} className="size-full object-cover" priority /></span>{!compact&&<span className={dark?'text-white':'text-foreground'}>SIGIZI</span>}</Link>}
