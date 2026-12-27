'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import Link from 'next/link'
import type { Campaign } from '@/lib/types'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix Leaflet default icon
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

export default function MapView({ campaigns }: { campaigns: Campaign[] }) {
  const [center, setCenter] = useState<[number, number]>([13.0499, 80.2824]) // Marina Beach default

  useEffect(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter([pos.coords.latitude, pos.coords.longitude])
      },
      () => {},
      { maximumAge: 5 * 60 * 1000, timeout: 4000 }
    )
  }, [])

  return (
    <MapContainer
      center={center}
      zoom={12}
      className="w-full h-full min-h-[500px]"
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer
        attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {campaigns.map((c) => (
        <Marker key={c.id} position={[c.lat, c.lng]}>
          <Popup>
            <div className="p-1 space-y-1.5 min-w-[160px]">
              <p className="font-bold text-sm text-[#1A1A1A] leading-tight">{c.title}</p>
              <p className="text-xs text-[#7A7874]">{c.location_name}</p>
              <div className="pt-1">
                <Link
                  href={`/campaign/${c.id}`}
                  className="inline-block bg-[#1A1A1A] text-white px-3 py-1 rounded-[8px] text-xs font-bold"
                >
                  View Details →
                </Link>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
