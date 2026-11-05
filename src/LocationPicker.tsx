import { useEffect, useRef, useState } from 'react'
import { Geolocation } from '@capacitor/geolocation'
import { Capacitor } from '@capacitor/core'
import { ArrowLeft, Check, Crosshair, LoaderCircle, MapPin, Navigation, X } from 'lucide-react'
import * as L from 'leaflet'
import type { DeliveryLocation } from './types'
import './location.css'
import 'leaflet/dist/leaflet.css'

type Coordinates = { lat: number; lng: number }
type Props = { initialLocation: DeliveryLocation | null; onClose: () => void; onConfirm: (location: DeliveryLocation) => void }
const DEFAULT_CENTER = { lat: 18.4861, lng: -69.9312 }

export default function LocationPicker({ initialLocation, onClose, onConfirm }: Props) {
  const mapElement = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const autoLocateStarted = useRef(false)
  const coordinates = useRef<Coordinates>(initialLocation ? { lat: initialLocation.lat, lng: initialLocation.lng } : DEFAULT_CENTER)
  const [point, setPoint] = useState(coordinates.current)
  const [address, setAddress] = useState(initialLocation?.address ?? '')
  const [reference, setReference] = useState(initialLocation?.reference ?? '')
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!mapElement.current || map.current) return
    const center = coordinates.current
    const instance = L.map(mapElement.current, { center: [center.lat, center.lng], zoom: initialLocation ? 17 : 13, zoomControl: false, maxZoom: 19 })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    }).addTo(instance)
    instance.attributionControl.setPrefix('')
    map.current = instance
    instance.on('moveend', () => {
      const next = instance.getCenter()
      const position = { lat: next.lat, lng: next.lng }
      coordinates.current = position
      setPoint(position)
    })
    return () => { instance.remove(); map.current = null }
  }, [initialLocation])

  useEffect(() => {
    if (initialLocation || autoLocateStarted.current) return
    autoLocateStarted.current = true
    const timer = window.setTimeout(() => { void useCurrentLocation() }, 250)
    return () => window.clearTimeout(timer)
  }, [initialLocation])

  async function useCurrentLocation() {
    setLocating(true); setError('')
    try {
      if (Capacitor.isNativePlatform()) {
        let permission = await Geolocation.checkPermissions()
        if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') permission = await Geolocation.requestPermissions()
        if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') throw new Error('Permite el acceso a tu ubicación para centrar el mapa.')
      }
      const position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 })
      const next = { lat: position.coords.latitude, lng: position.coords.longitude }
      coordinates.current = next; setPoint(next)
      map.current?.flyTo([next.lat, next.lng], 17, { duration: 0.7 })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No pudimos acceder al GPS. Revisa los permisos o mueve el mapa hasta tu dirección.')
    } finally { setLocating(false) }
  }

  function confirmLocation() {
    const cleanAddress = address.trim()
    if (!cleanAddress) { setError('Escribe la calle, el número y el sector para la entrega.'); return }
    setError('')
    onConfirm({ label: cleanAddress, address: cleanAddress, lat: point.lat, lng: point.lng, reference: reference.trim() })
  }

  return <main className="location-screen">
    <header className="location-appbar"><button type="button" className="location-back" onClick={onClose} aria-label="Volver"><ArrowLeft size={22}/></button><div><strong>Dirección de entrega</strong><small>Marca el punto exacto en el mapa</small></div><button type="button" className="location-close" onClick={onClose} aria-label="Cerrar"><X size={20}/></button></header>
    <div className="location-map-wrap"><div className="location-map" ref={mapElement}/><div className="location-pin" aria-hidden="true"><MapPin size={39} fill="#315d3a" stroke="white" strokeWidth={1.5}/><span/></div><div className="map-hint">{locating ? <><LoaderCircle className="spin" size={14}/> Buscando tu ubicación…</> : <><Crosshair size={14}/> Mueve el mapa para ajustar el pin</>}</div><button type="button" className="gps-button" onClick={useCurrentLocation} disabled={locating} aria-label="Usar mi ubicación actual">{locating ? <LoaderCircle className="spin" size={19}/> : <Navigation size={19}/>}</button></div>
    <section className="location-details"><div className="location-picked"><span className="picked-icon"><MapPin size={18}/></span><div><small>PIN DE ENTREGA</small><strong>Ubicación marcada en el mapa</strong><span>{point.lat.toFixed(5)}, {point.lng.toFixed(5)}</span></div></div>
      <label className="reference-label">Calle, número y sector <input required value={address} onChange={event => setAddress(event.target.value)} placeholder="Ej. Av. Winston Churchill 45, Piantini"/></label>
      <label className="reference-label">Apartamento, torre o referencia <span>Opcional</span><input value={reference} onChange={event => setReference(event.target.value)} placeholder="Ej. Torre 4, frente al parque"/></label>
      {error && <p className="location-error">{error}</p>}
      <p className="location-attribution">Tu dirección permanece en el dispositivo hasta que envíes el pedido.</p>
      <button type="button" className="confirm-location" onClick={confirmLocation}><Check size={18}/> Confirmar esta ubicación</button>
    </section>
  </main>
}
