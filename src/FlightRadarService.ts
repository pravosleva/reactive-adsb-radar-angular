import { computed, effect, Injectable, signal } from '@angular/core'
import L from 'leaflet'
import type { PlaneDto } from './types'

const SEED_PLANES: PlaneDto[] = [
  { hex: 'a43718', callsign: 'XAA3718', lat: 41.331172, lng: -73.891047, alt: 12400, gs: 310, track: 165 },
  { hex: 'a64123', callsign: 'EDV5015', lat: 39.978689, lng: -73.888987, alt: 18200, gs: 365, track: 35 },
  { hex: 'a19283', callsign: 'AAL2927', lat: 40.773365, lng: -73.880676, alt: 4200, gs: 195, track: 220 },
  { hex: 'a88211', callsign: 'DAL934', lat: 40.38658, lng: -73.881559, alt: 9800, gs: 280, track: 45 },
  { hex: 'a55102', callsign: 'JBU281', lat: 40.619659, lng: -73.856079, alt: 2100, gs: 160, track: 130 },
  { hex: 'a77401', callsign: 'DLH400', lat: 40.639766, lng: -73.792919, alt: 34000, gs: 485, track: 62 },
  { hex: 'a99120', callsign: 'ITY608', lat: 40.642827, lng: -73.791873, alt: 29500, gs: 460, track: 58 },
  { hex: 'a33019', callsign: 'CPA831', lat: 40.649356, lng: -73.788331, alt: 36000, gs: 510, track: 340 },
  { hex: 'a66128', callsign: 'ELY10', lat: 40.632294, lng: -73.769464, alt: 31000, gs: 475, track: 75 },
  { hex: 'a11092', callsign: 'SWA4433', lat: 39.827545, lng: -73.651269, alt: 24000, gs: 410, track: 15 },
]

@Injectable({ providedIn: 'root' })
export class FlightRadarService {
  public readonly pollTick = signal<number>(0)
  public readonly isPaused = signal<boolean>(false)
  public readonly isHudCollapsed = signal<boolean>(false)
  public readonly isSidebarCollapsed = signal<boolean>(false)
  public readonly showOnlyPinned = signal<boolean>(false)

  public readonly modeLabel = signal<string>('CONNECTING...')
  public readonly backoffMs = signal<number>(0)
  public readonly centerLat = signal<number>(40.6413)
  public readonly centerLng = signal<number>(-73.7781)

  public readonly selectedHex = signal<string | null>(null)
  public readonly searchQuery = signal<string>('')
  public readonly pinnedHexes = signal<Set<string>>(new Set())
  public readonly planes = signal<PlaneDto[]>(SEED_PLANES)
  public readonly routeInfo = signal<string | null>(null)

  private map: L.Map | null = null
  private markers = new Map<string, L.Marker>()
  private errorDelay = 2500

  public readonly selectedPlane = computed<PlaneDto | null>(() => {
    const hex = this.selectedHex()
    if (!hex) return null
    return this.planes().find((p) => p.hex === hex) ?? null
  })

  public readonly filteredPlanes = computed<PlaneDto[]>(() => {
    const q = this.searchQuery().trim().toUpperCase()
    const onlyPinned = this.showOnlyPinned()
    const pinned = this.pinnedHexes()
    let list = this.planes()

    if (onlyPinned) {
      list = list.filter((p) => pinned.has(p.hex))
    }
    if (q) {
      list = list.filter(
        (p) => p.callsign.toUpperCase().includes(q) || p.hex.toUpperCase().includes(q)
      )
    }
    return list
  })

  constructor() {
    queueMicrotask(() => this.initMap())

    // Нативный effect Angular для поллинга с onCleanup
    effect((onCleanup) => {
      const tick = this.pollTick()
      const lat = this.centerLat()
      const lng = this.centerLng()
      const paused = this.isPaused()
      void tick

      if (paused) return

      const controller = new AbortController()
      let timerId: number | undefined

      const runFetch = async () => {
        try {
          const zoom = this.map ? this.map.getZoom() : 9
          const radiusNm = zoom <= 6 ? 250 : zoom <= 8 ? 150 : 80
          const host = 'api.' + 'adsb.lol'
          const res = await fetch(`https://${host}/v2/point/${lat}/${lng}/${radiusNm}`, {
            signal: controller.signal,
          })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const json = await res.json()

          const pinned = this.pinnedHexes()
          const selected = this.selectedHex()

          const parsed: PlaneDto[] = (json.ac || [])
            .filter(
              (a: Record<string, unknown>) => typeof a.lat === 'number' && typeof a.lon === 'number'
            )
            .map((a: Record<string, unknown>) => ({
              hex: String(a.hex ?? ''),
              callsign: String(a.flight || a.hex || 'UNKNOWN').trim(),
              lat: Number(a.lat),
              lng: Number(a.lon),
              alt: typeof a.alt_baro === 'number' ? a.alt_baro : String(a.alt_baro ?? 'GND'),
              gs: Math.round(Number(a.gs ?? 0)),
              track: Math.round(Number(a.track ?? 0)),
            }))
            .sort((a: PlaneDto, b: PlaneDto) => {
              const aPrio = pinned.has(a.hex) || a.hex === selected ? 0 : 1
              const bPrio = pinned.has(b.hex) || b.hex === selected ? 0 : 1
              return aPrio - bPrio
            })
            .slice(0, 1500)

          this.errorDelay = 2500
          this.modeLabel.set('LIVE ADS-B (adsb.lol)')
          this.backoffMs.set(0)
          if (parsed.length > 0) {
            this.planes.set(parsed)
            this.syncMarkers(parsed)
          }

          timerId = window.setTimeout(() => {
            if (!this.isPaused()) {
              this.pollTick.update((t) => t + 1)
            }
          }, 4000)
        } catch (err) {
          if ((err as Error).name === 'AbortError') return
          const delay = this.errorDelay
          this.modeLabel.set(`BACKOFF (${delay}ms)`)
          this.backoffMs.set(delay)
          this.errorDelay = Math.min(delay * 2, 12000)
          timerId = window.setTimeout(() => {
            if (!this.isPaused()) {
              this.pollTick.update((t) => t + 1)
            }
          }, delay)
        }
      }

      runFetch()
      onCleanup(() => {
        controller.abort()
        if (timerId !== undefined) clearTimeout(timerId)
      })
    })

    // Автоскролл выбранного рейса
    effect(() => {
      const hex = this.selectedHex()
      if (!hex) return
      queueMicrotask(() => {
        const rowEl = document.querySelector(`.plane-list li[data-hex="${hex}"]`)
        rowEl?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    })
  }

  private initMap(): void {
    this.map = L.map('map', { zoomControl: false }).setView([40.6413, -73.7781], 9)
    const host = 'server.' + 'arcgisonline.com'
    const tileUrl = `https://${host}/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}`

    L.tileLayer(tileUrl, {
      attribution: '&copy; Esri, OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(this.map)

    this.map.on('moveend', () => {
      if (!this.map) return
      const c = this.map.getCenter()
      const nextLat = Number(c.lat.toFixed(4))
      const nextLng = Number(c.lng.toFixed(4))
      if (
        Math.abs(this.centerLat() - nextLat) >= 0.05 ||
        Math.abs(this.centerLng() - nextLng) >= 0.05
      ) {
        this.centerLat.set(nextLat)
        this.centerLng.set(nextLng)
      }
    })

    this.syncMarkers(this.planes())
  }

  private syncMarkers(list: PlaneDto[]): void {
    if (!this.map) return
    const activeHexes = new Set(list.map((p) => p.hex))

    for (const [hex, marker] of this.markers.entries()) {
      if (!activeHexes.has(hex)) {
        marker.remove()
        this.markers.delete(hex)
      }
    }

    const selected = this.selectedHex()
    const pinnedSet = this.pinnedHexes()

    for (const plane of list) {
      const isSelected = plane.hex === selected
      const isPinned = pinnedSet.has(plane.hex)
      const size: [number, number] = isPinned ? [28, 28] : [24, 24]
      const anchor: [number, number] = isPinned ? [14, 14] : [12, 12]

      const icon = L.divIcon({
        className: '',
        html: `<div class="plane-marker ${isSelected ? 'active' : ''} ${isPinned ? 'pinned' : ''}" style="transform: rotate(${plane.track}deg)">✈</div>`,
        iconSize: size,
        iconAnchor: anchor,
      })

      let marker = this.markers.get(plane.hex)
      if (!marker) {
        marker = L.marker([plane.lat, plane.lng], { icon }).addTo(this.map)
        marker.on('click', () => this.selectPlane(plane))
        this.markers.set(plane.hex, marker)
      } else {
        marker.setLatLng([plane.lat, plane.lng])
        marker.setIcon(icon)
      }
    }
  }

  public selectPlane = async (plane: PlaneDto): Promise<void> => {
    this.selectedHex.set(plane.hex)
    this.routeInfo.set('Loading route...')
    this.syncMarkers(this.planes())

    try {
      const host = 'api.' + 'adsb.lol'
      const res = await fetch(`https://${host}/api/0/routeset`, {
        method: 'POST',
        body: JSON.stringify({
          planes: [{ callsign: plane.callsign, lat: plane.lat, lng: plane.lng }],
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const item = Array.isArray(data) ? data[0] : null
      this.routeInfo.set(
        item?._airports?.map((a: { iata?: string; icao?: string }) => a.iata || a.icao).join(' → ') ||
          'Route N/A'
      )
    } catch {
      this.routeInfo.set('Route N/A')
    }
  }

  public togglePin = (hex: string, event?: Event): void => {
    event?.stopPropagation()
    const next = new Set(this.pinnedHexes())
    if (next.has(hex)) {
      next.delete(hex)
    } else {
      next.add(hex)
    }
    this.pinnedHexes.set(next)
    if (next.size === 0) {
      this.showOnlyPinned.set(false)
    }
    this.syncMarkers(this.planes())
  }

  public togglePause = (): void => {
    const next = !this.isPaused()
    this.isPaused.set(next)
    if (!next) {
      this.pollTick.update((t) => t + 1)
    }
  }

  public toggleHud = (): void => {
    this.isHudCollapsed.update((v) => !v)
  }

  public toggleSidebar = (): void => {
    this.isSidebarCollapsed.update((v) => !v)
  }

  public toggleOnlyPinned = (): void => {
    this.showOnlyPinned.update((v) => !v)
  }
}
