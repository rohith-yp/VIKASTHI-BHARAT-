import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix missing Leaflet marker icons issue in Webpack/Vite bundlers
delete L.Icon.Default.prototype._getIconUrl;

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const hospitalIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const ambulanceIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [30, 48],
  iconAnchor: [15, 48],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

export default function MapView({ userLocation, hospitals = [], ambulanceLocation = null, onSelectHospital, height = '220px' }) {
  const centerLat = userLocation?.lat || 12.9716;
  const centerLng = userLocation?.lng || 77.5946;

  return (
    <div style={{ height, width: '100%', borderRadius: '14px', overflow: 'hidden', marginBottom: '16px', border: '1px solid #2D3748' }}>
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={12}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <RecenterMap center={[centerLat, centerLng]} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="dark-map-tiles"
        />

        {/* User Location Marker */}
        {userLocation && userLocation.lat && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
            <Popup>
              <strong>Your Emergency Location 📍</strong>
            </Popup>
          </Marker>
        )}

        {/* Hospital Markers */}
        {hospitals.map((h, idx) => (
          <Marker
            key={h.id || idx}
            position={[h.lat, h.lng]}
            icon={hospitalIcon}
            eventHandlers={{
              click: () => onSelectHospital && onSelectHospital(h),
            }}
          >
            <Popup>
              <div style={{ padding: '4px' }}>
                <strong style={{ color: '#DC2626' }}>#{h.rank || idx + 1} {h.name}</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px' }}>📍 {h.address}</p>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px' }}>🛏️ Beds: {h.available_beds} | 🚑 Dist: {h.distance_km}km ({h.eta_minutes} min)</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Live Ambulance Marker if tracking */}
        {ambulanceLocation && (
          <Marker position={[ambulanceLocation.lat, ambulanceLocation.lng]} icon={ambulanceIcon}>
            <Popup>
              <strong>🚑 Live Ambulance Position</strong>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
