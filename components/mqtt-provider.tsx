'use client'

import mqtt, { MqttClient } from 'mqtt'
import { createContext, useContext, useRef, useState } from 'react'

export type MqttConfig = { host: string; port: string; protocol: 'ws' | 'wss'; clientId: string; username: string; password: string; topics: string }
export type Reading = { weight: number; height: number; childId?: string; deviceId?: string; timestamp: string }
type Ctx = { status: string; config: MqttConfig; readings: Reading[]; logs: string[]; connect: (c: MqttConfig) => void; disconnect: () => void }

const DEVICE_TOPIC = 'sigizi/timbangan-01/data'
const initial: MqttConfig = { host: 'broker.hivemq.com', port: '8884', protocol: 'wss', clientId: 'sigizi-dashboard-' + Math.random().toString(16).slice(2, 9), username: '', password: '', topics: DEVICE_TOPIC }
const Context = createContext<Ctx | null>(null)

function decodePayload(payload: Uint8Array | string): string {
  if (typeof payload === 'string') return payload.trim()
  return new TextDecoder('utf-8', { fatal: false }).decode(payload).trim()
}

function parseReading(payload: Uint8Array | string): Reading | null {
  const raw = decodePayload(payload)
  if (!raw) return null

  try {
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object') throw new Error('payload bukan object JSON')
    const value = data as Record<string, unknown>
    if (typeof value.berat !== 'number' || !Number.isFinite(value.berat)) throw new Error('berat harus number')
    if (typeof value.tinggi !== 'number' || !Number.isFinite(value.tinggi)) throw new Error('tinggi harus number')
    if (typeof value.id_anak !== 'string' || !value.id_anak.trim()) throw new Error('id_anak harus string')
    if (typeof value.timestamp !== 'string' || !value.timestamp.trim()) throw new Error('timestamp harus string')
    return { weight: value.berat, height: value.tinggi, childId: value.id_anak, deviceId: typeof value.device_id === 'string' ? value.device_id : undefined, timestamp: value.timestamp }
  } catch (error) {
    console.warn('[SIGIZI MQTT] Payload RAW ditolak:', raw)
    throw error
  }
}

export function MqttProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState('Terputus')
  const [config, setConfig] = useState(() => {
    if (typeof window === 'undefined') return initial
    try {
      const saved = JSON.parse(localStorage.getItem('sigizi-mqtt') || 'null') as Partial<MqttConfig> | null
      if (!saved) return initial
      const migrated = {
        ...initial,
        ...saved,
        topics: saved.topics === 'sigizi/demo/data' || saved.topics === 'sigizi/data' ? DEVICE_TOPIC : (saved.topics || DEVICE_TOPIC),
        clientId: saved.clientId || initial.clientId,
      }
      localStorage.setItem('sigizi-mqtt', JSON.stringify(migrated))
      return migrated
    } catch {
      return initial
    }
  })
  const [readings, setReadings] = useState<Reading[]>([])
  const [logs, setLogs] = useState<string[]>([])
  const client = useRef<MqttClient | null>(null)

  function log(message: string) { setLogs((items) => [`${new Date().toLocaleTimeString('id-ID')} — ${message}`, ...items].slice(0, 8)) }

  function connect(nextConfig: MqttConfig) {
    client.current?.end(true)
    setConfig(nextConfig)
    localStorage.setItem('sigizi-mqtt', JSON.stringify(nextConfig))
    setStatus('Menghubungkan...')
    const url = `${nextConfig.protocol}://${nextConfig.host}:${nextConfig.port}/mqtt`

    try {
      const next = mqtt.connect(url, { clientId: nextConfig.clientId, username: nextConfig.username || undefined, password: nextConfig.password || undefined, clean: true, keepalive: 30, reconnectPeriod: 3000, connectTimeout: 10000 })
      client.current = next
      next.on('connect', () => {
        if (client.current !== next) return
        setStatus('Terhubung')
        log(`Terhubung ke ${nextConfig.host}`)
        nextConfig.topics.split(',').map((topic) => topic.trim()).filter(Boolean).forEach((topic) => next.subscribe(topic))
      })
      next.on('reconnect', () => { if (client.current === next) { setStatus('Menghubungkan...'); log('Mencoba menghubungkan ulang...') } })
      next.on('close', () => { if (client.current === next) { setStatus('Terputus'); log('Koneksi ditutup oleh broker atau jaringan') } })
      next.on('offline', () => { if (client.current === next) { setStatus('Terputus'); log('Broker tidak tersedia / client offline') } })
      next.on('error', (error) => { if (client.current === next) { setStatus('Gagal Terhubung'); log(`Kesalahan MQTT: ${error.message}`) } })
      next.on('message', (_topic, payload) => {
        if (client.current !== next) return
        try {
          const reading = parseReading(payload)
          if (!reading) return
          setReadings((items) => [reading, ...items].slice(0, 30))
          log(`Diterima: ${reading.weight} kg, ${reading.height} cm`)
        } catch (error) {
          log(`Payload ditolak: ${(error as Error).message}`)
        }
      })
    } catch (error) {
      setStatus('Gagal Terhubung')
      log((error as Error).message)
    }
  }

  function disconnect() { client.current?.end(); client.current = null; setStatus('Terputus'); log('Koneksi diputuskan') }
  return <Context.Provider value={{ status, config, readings, logs, connect, disconnect }}>{children}</Context.Provider>
}

export function useMqtt() { const context = useContext(Context); if (!context) throw new Error('useMqtt must be inside MqttProvider'); return context }
