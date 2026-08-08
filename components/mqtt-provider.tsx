'use client'

import mqtt, { MqttClient } from 'mqtt'
import {
  createContext,
  useContext,
  useRef,
  useState,
} from 'react'

// =====================================================
// TYPES
// =====================================================

export type MqttConfig = {
  host: string
  port: string
  protocol: 'ws' | 'wss'
  clientId: string
  username: string
  password: string
  topics: string
}

export type Reading = {
  weight: number
  height: number
  childId?: string
  deviceId?: string
  timestamp: string
}

type Ctx = {
  status: string
  config: MqttConfig
  readings: Reading[]
  logs: string[]
  connect: (c: MqttConfig) => void
  disconnect: () => void
}

// =====================================================
// MQTT CONFIG
// =====================================================

const DEVICE_TOPIC = 'sigizi/timbangan-01/data'

// =====================================================
// CLIENT ID GENERATOR
// =====================================================
//
// PENTING:
// broker.hivemq.com adalah broker PUBLIK yang dipakai
// banyak orang. Kalau ada 2 client konek dengan Client ID
// yang SAMA PERSIS, broker akan MEMUTUS koneksi yang lama
// (sesuai spec MQTT). Ini penyebab paling umum koneksi
// "putus sendiri" padahal sebelumnya sempat konek.
//
// Karena itu Client ID:
// 1. Dibuat seunik mungkin (crypto random, bukan cuma
//    Math.random yang gampang collide).
// 2. TIDAK disimpan permanen di localStorage. Setiap kali
//    tab/browser dibuka ulang, ID baru dibuat. Ini mencegah
//    2 tab (atau 2 device browser) memakai ID yang identik
//    dan saling menendang koneksi satu sama lain.
//
// Kalau user mengetik Client ID custom secara manual di
// form pengaturan, ID itu yang dipakai (dihormati apa
// adanya) — regenerasi otomatis di atas hanya berlaku untuk
// nilai default awal.
// =====================================================

function generateClientId(): string {
  const randomPart =
    typeof crypto !== 'undefined' &&
    'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(16).slice(2, 10) +
        Math.random().toString(16).slice(2, 6)

  // Sisipkan timestamp juga supaya makin kecil
  // kemungkinan bentrok kalau randomUUID tidak tersedia.
  const timePart = Date.now().toString(16).slice(-6)

  return `sigizi-dashboard-${timePart}-${randomPart}`
}

function buildInitialConfig(): MqttConfig {
  return {
    host: 'broker.hivemq.com',
    port: '8884',
    protocol: 'wss',
    clientId: generateClientId(),
    username: '',
    password: '',
    topics: DEVICE_TOPIC,
  }
}

// =====================================================
// CONTEXT
// =====================================================

const Context = createContext<Ctx | null>(null)

// =====================================================
// PAYLOAD DECODER
// =====================================================

function decodePayload(
  payload: Uint8Array | string
): string {
  if (typeof payload === 'string') {
    return payload.trim()
  }

  try {
    return new TextDecoder('utf-8', {
      fatal: false,
    })
      .decode(payload)
      .trim()
  } catch (error) {
    console.error(
      '[SIGIZI MQTT] Gagal decode payload:',
      error
    )

    return ''
  }
}

// =====================================================
// PARSE MQTT PAYLOAD
// =====================================================

function parseReading(
  payload: Uint8Array | string
): Reading | null {
  let raw = ''

  try {
    raw = decodePayload(payload)

    if (!raw) {
      console.warn(
        '[SIGIZI MQTT] Payload kosong, diabaikan.'
      )
      return null
    }

    console.log('[SIGIZI MQTT] RAW PAYLOAD:', raw)
    console.log(
      '[SIGIZI MQTT] PAYLOAD LENGTH:',
      raw.length
    )

    const data: unknown = JSON.parse(raw)

    if (!data || typeof data !== 'object') {
      throw new Error('payload bukan object JSON')
    }

    const value = data as Record<string, unknown>

    if (
      typeof value.berat !== 'number' ||
      !Number.isFinite(value.berat)
    ) {
      throw new Error('berat harus number')
    }

    if (
      typeof value.tinggi !== 'number' ||
      !Number.isFinite(value.tinggi)
    ) {
      throw new Error('tinggi harus number')
    }

    if (
      typeof value.id_anak !== 'string' ||
      !value.id_anak.trim()
    ) {
      throw new Error('id_anak harus string')
    }

    if (
      typeof value.timestamp !== 'string' ||
      !value.timestamp.trim()
    ) {
      throw new Error('timestamp harus string')
    }

    return {
      weight: value.berat,
      height: value.tinggi,
      childId: value.id_anak,
      deviceId:
        typeof value.device_id === 'string'
          ? value.device_id
          : undefined,
      timestamp: value.timestamp,
    }
  } catch (error) {
    console.error(
      '[SIGIZI MQTT] JSON PARSE ERROR:',
      error
    )
    console.error(
      '[SIGIZI MQTT] RAW PAYLOAD:',
      JSON.stringify(raw)
    )

    if (error instanceof Error) {
      throw error
    }

    throw new Error('Payload JSON tidak valid')
  }
}

// =====================================================
// PROVIDER
// =====================================================

export function MqttProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [status, setStatus] = useState('Terputus')

  // ===================================================
  // MQTT CONFIG STATE
  // ===================================================
  //
  // host/port/protocol/username/password/topics DIPERSIST
  // ke localStorage seperti biasa. clientId SENGAJA TIDAK
  // dipersist secara default — lihat penjelasan di
  // generateClientId() di atas. Kalau user pernah mengetik
  // clientId custom secara manual, nilai itu tetap dipakai
  // karena tersimpan bersama config yang lain.
  // ===================================================

  const [config, setConfig] = useState<MqttConfig>(() => {
    const fresh = buildInitialConfig()

    if (typeof window === 'undefined') {
      return fresh
    }

    try {
      const saved = JSON.parse(
        localStorage.getItem('sigizi-mqtt') || 'null'
      ) as
        | (Partial<MqttConfig> & {
            clientIdIsCustom?: boolean
          })
        | null

      if (!saved) {
        return fresh
      }

      const migrated: MqttConfig = {
        ...fresh,
        ...saved,

        topics:
          saved.topics === 'sigizi/demo/data' ||
          saved.topics === 'sigizi/data'
            ? DEVICE_TOPIC
            : saved.topics || DEVICE_TOPIC,

        // Hanya pakai clientId lama kalau user memang
        // menandainya sebagai custom. Kalau tidak,
        // selalu regenerasi ID baru tiap sesi supaya
        // tidak bentrok dengan tab/sesi lain.
        clientId: saved.clientIdIsCustom
          ? saved.clientId || fresh.clientId
          : fresh.clientId,
      }

      return migrated
    } catch (error) {
      console.warn(
        '[SIGIZI MQTT] Gagal membaca konfigurasi tersimpan:',
        error
      )

      return fresh
    }
  })

  const [readings, setReadings] = useState<Reading[]>([])
  const [logs, setLogs] = useState<string[]>([])

  const client = useRef<MqttClient | null>(null)

  // Menandai apakah "MQTT belum terhubung" sudah dicatat,
  // supaya tidak spam log tiap kali komponen lain memanggil
  // status ini berulang-ulang.
  const wasConnectedRef = useRef(true)

  function log(message: string) {
    setLogs((items) =>
      [
        `${new Date().toLocaleTimeString('id-ID')} — ${message}`,
        ...items,
      ].slice(0, 8)
    )
  }

  // ===================================================
  // CONNECT
  // ===================================================

  function connect(nextConfig: MqttConfig) {
    if (client.current) {
      try {
        client.current.end(true)
      } catch {
        // ignore
      }
      client.current = null
    }

    setConfig(nextConfig)

    // Simpan config. Tandai clientIdIsCustom = true supaya
    // ID ini tetap dipakai lagi di sesi berikutnya (user
    // sudah sengaja menentukan ID sendiri lewat form).
    localStorage.setItem(
      'sigizi-mqtt',
      JSON.stringify({
        ...nextConfig,
        clientIdIsCustom: true,
      })
    )

    setStatus('Menghubungkan...')

    const url =
      `${nextConfig.protocol}://` +
      `${nextConfig.host}:` +
      `${nextConfig.port}/mqtt`

    console.log('[SIGIZI MQTT] Connecting:', url)
    console.log(
      '[SIGIZI MQTT] Client ID:',
      nextConfig.clientId
    )
    console.log('[SIGIZI MQTT] Topic:', nextConfig.topics)

    try {
      const next = mqtt.connect(url, {
        clientId: nextConfig.clientId,
        username: nextConfig.username || undefined,
        password: nextConfig.password || undefined,
        clean: true,
        keepalive: 30,
        reconnectPeriod: 3000,
        connectTimeout: 10000,
        protocolVersion: 4,
      })

      client.current = next

      // =================================================
      // CONNECT EVENT
      // =================================================

      next.on('connect', (connack) => {
        if (client.current !== next) return

        wasConnectedRef.current = true
        setStatus('Terhubung')
        log(`Terhubung ke ${nextConfig.host}`)

        console.log(
          '[SIGIZI MQTT] CONNACK sessionPresent:',
          connack?.sessionPresent
        )

        const topics = nextConfig.topics
          .split(',')
          .map((topic) => topic.trim())
          .filter(Boolean)

        console.log(
          '[SIGIZI MQTT] Subscribe topics:',
          topics
        )

        topics.forEach((topic) => {
          next.subscribe(topic, (error, granted) => {
            if (error) {
              console.error(
                '[SIGIZI MQTT] Subscribe error:',
                error
              )
              log(`Gagal subscribe: ${topic}`)
              return
            }

            console.log(
              `[SIGIZI MQTT] Subscribe berhasil: ${topic}`,
              granted
            )
            log(`Subscribe: ${topic}`)
          })
        })
      })

      // =================================================
      // RECONNECT
      // =================================================

      next.on('reconnect', () => {
        if (client.current !== next) return

        setStatus('Menghubungkan...')

        // Log hanya sekali per transisi, bukan tiap
        // percobaan, supaya tidak spam kalau broker
        // publiknya sedang tidak stabil.
        if (wasConnectedRef.current) {
          log('Koneksi putus. Mencoba menghubungkan ulang...')
          wasConnectedRef.current = false
        }
      })

      // =================================================
      // CLOSE
      // =================================================

      next.on('close', () => {
        if (client.current !== next) return

        setStatus('Terputus')

        if (wasConnectedRef.current) {
          log('Koneksi ditutup oleh broker atau jaringan')
          wasConnectedRef.current = false
        }
      })

      // =================================================
      // OFFLINE
      // =================================================

      next.on('offline', () => {
        if (client.current !== next) return

        setStatus('Terputus')

        if (wasConnectedRef.current) {
          log('Broker tidak tersedia / client offline')
          wasConnectedRef.current = false
        }
      })

      // =================================================
      // ERROR
      // =================================================

      next.on('error', (error) => {
        if (client.current !== next) return

        // Cetak detail selengkap mungkin untuk diagnosa —
        // termasuk kode jika tersedia (mis. ECONNRESET,
        // "Connection refused: not authorized", dll).
        const code = (error as { code?: string | number })
          ?.code

        console.error('[SIGIZI MQTT] MQTT ERROR:', error)
        if (code !== undefined) {
          console.error('[SIGIZI MQTT] ERROR CODE:', code)
        }

        setStatus('Gagal Terhubung')
        log(
          `Kesalahan MQTT: ${error.message}${
            code !== undefined ? ` (${code})` : ''
          }`
        )
      })

      // =================================================
      // MESSAGE
      // =================================================

      next.on('message', (topic, payload) => {
        if (client.current !== next) return

        console.log('[SIGIZI MQTT] MESSAGE RECEIVED')
        console.log('[SIGIZI MQTT] Topic:', topic)
        console.log(
          '[SIGIZI MQTT] Payload type:',
          typeof payload
        )
        console.log(
          '[SIGIZI MQTT] Payload length:',
          payload?.length
        )

        try {
          const reading = parseReading(payload)

          if (!reading) return

          setReadings((items) =>
            [reading, ...items].slice(0, 30)
          )

          log(
            `Diterima: ${reading.weight} kg, ${reading.height} cm`
          )

          console.log(
            '[SIGIZI MQTT] READING VALID:',
            reading
          )
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : 'Payload MQTT tidak valid'

          console.error(
            '[SIGIZI MQTT] Payload rejected:',
            error
          )

          log(`Payload ditolak: ${message}`)
        }
      })
    } catch (error) {
      console.error(
        '[SIGIZI MQTT] Connect exception:',
        error
      )

      setStatus('Gagal Terhubung')
      log(
        error instanceof Error
          ? error.message
          : 'Gagal membuat koneksi MQTT'
      )
    }
  }

  // =====================================================
  // DISCONNECT
  // =====================================================

  function disconnect() {
    if (client.current) {
      try {
        client.current.end(true)
      } catch {
        // ignore
      }
    }

    client.current = null
    setStatus('Terputus')
    log('Koneksi diputuskan')
  }

  return (
    <Context.Provider
      value={{
        status,
        config,
        readings,
        logs,
        connect,
        disconnect,
      }}
    >
      {children}
    </Context.Provider>
  )
}

// =====================================================
// HOOK
// =====================================================

export function useMqtt() {
  const context = useContext(Context)

  if (!context) {
    throw new Error('useMqtt must be inside MqttProvider')
  }

  return context
}
