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

const initial: MqttConfig = {
  host: 'broker.hivemq.com',
  port: '8884',
  protocol: 'wss',

  // Client ID browser dibuat unik
  clientId:
    'sigizi-dashboard-' +
    Math.random()
      .toString(16)
      .slice(2, 9),

  username: '',
  password: '',

  topics: DEVICE_TOPIC,
}

// =====================================================
// CONTEXT
// =====================================================

const Context =
  createContext<Ctx | null>(null)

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
    return new TextDecoder(
      'utf-8',
      {
        fatal: false,
      }
    )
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
    // ---------------------------------------------------
    // Decode payload
    // ---------------------------------------------------

    raw = decodePayload(payload)

    // ---------------------------------------------------
    // Payload kosong
    // ---------------------------------------------------

    if (!raw) {
      console.warn(
        '[SIGIZI MQTT] Payload kosong, diabaikan.'
      )

      return null
    }

    // ---------------------------------------------------
    // DEBUG RAW PAYLOAD
    // ---------------------------------------------------

    console.log(
      '[SIGIZI MQTT] RAW PAYLOAD:',
      raw
    )

    console.log(
      '[SIGIZI MQTT] PAYLOAD LENGTH:',
      raw.length
    )

    // ---------------------------------------------------
    // JSON PARSE
    // ---------------------------------------------------

    const data: unknown =
      JSON.parse(raw)

    // ---------------------------------------------------
    // Pastikan object
    // ---------------------------------------------------

    if (
      !data ||
      typeof data !== 'object'
    ) {
      throw new Error(
        'payload bukan object JSON'
      )
    }

    const value =
      data as Record<
        string,
        unknown
      >

    // ---------------------------------------------------
    // VALIDASI BERAT
    // ---------------------------------------------------

    if (
      typeof value.berat !==
        'number' ||
      !Number.isFinite(
        value.berat
      )
    ) {
      throw new Error(
        'berat harus number'
      )
    }

    // ---------------------------------------------------
    // VALIDASI TINGGI
    // ---------------------------------------------------

    if (
      typeof value.tinggi !==
        'number' ||
      !Number.isFinite(
        value.tinggi
      )
    ) {
      throw new Error(
        'tinggi harus number'
      )
    }

    // ---------------------------------------------------
    // VALIDASI ID ANAK
    // ---------------------------------------------------

    if (
      typeof value.id_anak !==
        'string' ||
      !value.id_anak.trim()
    ) {
      throw new Error(
        'id_anak harus string'
      )
    }

    // ---------------------------------------------------
    // VALIDASI TIMESTAMP
    // ---------------------------------------------------

    if (
      typeof value.timestamp !==
        'string' ||
      !value.timestamp.trim()
    ) {
      throw new Error(
        'timestamp harus string'
      )
    }

    // ---------------------------------------------------
    // RETURN READING
    // ---------------------------------------------------

    return {
      weight: value.berat,

      height: value.tinggi,

      childId:
        value.id_anak,

      deviceId:
        typeof value.device_id ===
        'string'
          ? value.device_id
          : undefined,

      timestamp:
        value.timestamp,
    }
  } catch (error) {
    // ---------------------------------------------------
    // ERROR DEBUG
    // ---------------------------------------------------

    console.error(
      '[SIGIZI MQTT] JSON PARSE ERROR:',
      error
    )

    console.error(
      '[SIGIZI MQTT] RAW PAYLOAD:',
      JSON.stringify(raw)
    )

    // ---------------------------------------------------
    // Lempar error ke message handler
    // ---------------------------------------------------

    if (
      error instanceof Error
    ) {
      throw error
    }

    throw new Error(
      'Payload JSON tidak valid'
    )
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
  // ===================================================
  // STATE
  // ===================================================

  const [
    status,
    setStatus,
  ] = useState(
    'Terputus'
  )

  // ===================================================
  // MQTT CONFIG STATE
  // ===================================================

  const [
    config,
    setConfig,
  ] = useState<MqttConfig>(
    () => {
      if (
        typeof window ===
        'undefined'
      ) {
        return initial
      }

      try {
        const saved =
          JSON.parse(
            localStorage.getItem(
              'sigizi-mqtt'
            ) || 'null'
          ) as
            | Partial<MqttConfig>
            | null

        // Tidak ada config tersimpan
        if (!saved) {
          return initial
        }

        // ------------------------------------------------
        // MIGRATION CONFIG LAMA
        // ------------------------------------------------

        const migrated: MqttConfig =
          {
            ...initial,
            ...saved,

            topics:
              saved.topics ===
                'sigizi/demo/data' ||
              saved.topics ===
                'sigizi/data'
                ? DEVICE_TOPIC
                : (
                    saved.topics ||
                    DEVICE_TOPIC
                  ),

            clientId:
              saved.clientId ||
              initial.clientId,
          }

        localStorage.setItem(
          'sigizi-mqtt',
          JSON.stringify(
            migrated
          )
        )

        return migrated
      } catch (error) {
        console.warn(
          '[SIGIZI MQTT] Gagal membaca konfigurasi tersimpan:',
          error
        )

        return initial
      }
    }
  )

  // ===================================================
  // READINGS
  // ===================================================

  const [
    readings,
    setReadings,
  ] = useState<Reading[]>(
    []
  )

  // ===================================================
  // LOGS
  // ===================================================

  const [
    logs,
    setLogs,
  ] = useState<string[]>(
    []
  )

  // ===================================================
  // MQTT CLIENT REF
  // ===================================================

  const client =
    useRef<MqttClient | null>(
      null
    )

  // ===================================================
  // LOG FUNCTION
  // ===================================================

  function log(
    message: string
  ) {
    setLogs(
      (items) =>
        [
          `${new Date().toLocaleTimeString(
            'id-ID'
          )} — ${message}`,
          ...items,
        ].slice(0, 8)
    )
  }

  // ===================================================
  // CONNECT
  // ===================================================

  function connect(
    nextConfig: MqttConfig
  ) {
    // ------------------------------------------------
    // Tutup client lama
    // ------------------------------------------------

    if (client.current) {
      try {
        client.current.end(
          true
        )
      } catch {
        // ignore
      }

      client.current = null
    }

    // ------------------------------------------------
    // Simpan config
    // ------------------------------------------------

    setConfig(
      nextConfig
    )

    localStorage.setItem(
      'sigizi-mqtt',
      JSON.stringify(
        nextConfig
      )
    )

    // ------------------------------------------------
    // Status
    // ------------------------------------------------

    setStatus(
      'Menghubungkan...'
    )

    // ------------------------------------------------
    // MQTT WebSocket URL
    // ------------------------------------------------

    const url =
      `${nextConfig.protocol}://` +
      `${nextConfig.host}:` +
      `${nextConfig.port}/mqtt`

    console.log(
      '[SIGIZI MQTT] Connecting:',
      url
    )

    console.log(
      '[SIGIZI MQTT] Client ID:',
      nextConfig.clientId
    )

    console.log(
      '[SIGIZI MQTT] Topic:',
      nextConfig.topics
    )

    try {
      // =================================================
      // CREATE MQTT CLIENT
      // =================================================

      const next =
        mqtt.connect(
          url,
          {
            clientId:
              nextConfig.clientId,

            username:
              nextConfig.username ||
              undefined,

            password:
              nextConfig.password ||
              undefined,

            clean: true,

            keepalive: 30,

            reconnectPeriod: 3000,

            connectTimeout: 10000,

            // ------------------------------------------------
            // MQTT protocol
            // ------------------------------------------------

            protocolVersion: 4,
          }
        )

      // ------------------------------------------------
      // Simpan client
      // ------------------------------------------------

      client.current =
        next

      // =================================================
      // CONNECT EVENT
      // =================================================

      next.on(
        'connect',
        () => {
          if (
            client.current !==
            next
          ) {
            return
          }

          setStatus(
            'Terhubung'
          )

          log(
            `Terhubung ke ${nextConfig.host}`
          )

          // ------------------------------------------------
          // SUBSCRIBE
          // ------------------------------------------------

          const topics =
            nextConfig.topics
              .split(',')
              .map(
                (topic) =>
                  topic.trim()
              )
              .filter(Boolean)

          console.log(
            '[SIGIZI MQTT] Subscribe topics:',
            topics
          )

          topics.forEach(
            (topic) => {
              next.subscribe(
                topic,
                (
                  error
                ) => {
                  if (
                    error
                  ) {
                    console.error(
                      '[SIGIZI MQTT] Subscribe error:',
                      error
                    )

                    log(
                      `Gagal subscribe: ${topic}`
                    )

                    return
                  }

                  console.log(
                    `[SIGIZI MQTT] Subscribe berhasil: ${topic}`
                  )

                  log(
                    `Subscribe: ${topic}`
                  )
                }
              )
            }
          )
        }
      )

      // =================================================
      // RECONNECT
      // =================================================

      next.on(
        'reconnect',
        () => {
          if (
            client.current !==
            next
          ) {
            return
          }

          setStatus(
            'Menghubungkan...'
          )

          log(
            'Mencoba menghubungkan ulang...'
          )
        }
      )

      // =================================================
      // CLOSE
      // =================================================

      next.on(
        'close',
        () => {
          if (
            client.current !==
            next
          ) {
            return
          }

          setStatus(
            'Terputus'
          )

          log(
            'Koneksi ditutup oleh broker atau jaringan'
          )
        }
      )

      // =================================================
      // OFFLINE
      // =================================================

      next.on(
        'offline',
        () => {
          if (
            client.current !==
            next
          ) {
            return
          }

          setStatus(
            'Terputus'
          )

          log(
            'Broker tidak tersedia / client offline'
          )
        }
      )

      // =================================================
      // ERROR
      // =================================================

      next.on(
        'error',
        (
          error
        ) => {
          if (
            client.current !==
            next
          ) {
            return
          }

          console.error(
            '[SIGIZI MQTT] MQTT ERROR:',
            error
          )

          setStatus(
            'Gagal Terhubung'
          )

          log(
            `Kesalahan MQTT: ${error.message}`
          )
        }
      )

      // =================================================
      // MESSAGE
      // =================================================

      next.on(
        'message',
        (
          topic,
          payload
        ) => {
          // ------------------------------------------------
          // Pastikan ini client aktif
          // ------------------------------------------------

          if (
            client.current !==
            next
          ) {
            return
          }

          // ------------------------------------------------
          // DEBUG MESSAGE
          // ------------------------------------------------

          console.log(
            '[SIGIZI MQTT] MESSAGE RECEIVED'
          )

          console.log(
            '[SIGIZI MQTT] Topic:',
            topic
          )

          console.log(
            '[SIGIZI MQTT] Payload type:',
            typeof payload
          )

          console.log(
            '[SIGIZI MQTT] Payload length:',
            payload?.length
          )

          try {
            // ------------------------------------------------
            // PARSE PAYLOAD
            // ------------------------------------------------

            const reading =
              parseReading(
                payload
              )

            // Payload kosong
            if (!reading) {
              return
            }

            // ------------------------------------------------
            // UPDATE READINGS
            // ------------------------------------------------

            setReadings(
              (
                items
              ) =>
                [
                  reading,
                  ...items,
                ].slice(0, 30)
            )

            // ------------------------------------------------
            // LOG
            // ------------------------------------------------

            log(
              `Diterima: ${reading.weight} kg, ${reading.height} cm`
            )

            console.log(
              '[SIGIZI MQTT] READING VALID:',
              reading
            )
          } catch (
            error
          ) {
            // ------------------------------------------------
            // ERROR PAYLOAD
            // ------------------------------------------------

            const message =
              error instanceof
              Error
                ? error.message
                : 'Payload MQTT tidak valid'

            console.error(
              '[SIGIZI MQTT] Payload rejected:',
              error
            )

            log(
              `Payload ditolak: ${message}`
            )
          }
        }
      )
    } catch (
      error
    ) {
      // =================================================
      // CONNECT EXCEPTION
      // =================================================

      console.error(
        '[SIGIZI MQTT] Connect exception:',
        error
      )

      setStatus(
        'Gagal Terhubung'
      )

      log(
        error instanceof
          Error
          ? error.message
          : 'Gagal membuat koneksi MQTT'
      )
    }
  }

  // =====================================================
  // DISCONNECT
  // =====================================================

  function disconnect() {
    if (
      client.current
    ) {
      try {
        client.current.end(
          true
        )
      } catch {
        // ignore
      }
    }

    client.current =
      null

    setStatus(
      'Terputus'
    )

    log(
      'Koneksi diputuskan'
    )
  }

  // =====================================================
  // PROVIDER
  // =====================================================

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
  const context =
    useContext(
      Context
    )

  if (!context) {
    throw new Error(
      'useMqtt must be inside MqttProvider'
    )
  }

  return context
}