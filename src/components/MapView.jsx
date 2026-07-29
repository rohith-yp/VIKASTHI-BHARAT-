import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Custom SVG Icons for Leaflet
const createUserIcon = () => {
  return L.divIcon({
    className: 'custom-user-marker',
    html: `<div style="
      background-color: #2563EB;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 3px solid #FFFFFF;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #FFFFFF;
      font-size: 16px;
    ">📍</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  });
};

const createHospitalIcon = (rank) => {
  return L.divIcon({
    className: 'custom-hospital-marker',
    html: `<div style="
      background-color: ${rank === 1 ? '#DC2626' : '#2563EB'};
      color: #FFFFFF;
      font-weight: 800;
      font-size: 12px;
      padding: 4px 8px;
      border-radius: 12px;
      border: 2px solid #FFFFFF;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
      display: flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    ">🏥 #${rank}</div>`,
    iconSize: [50, 26],
    iconAnchor: [25, 13],
    popupAnchor: [0, -13]
  });
};

const createAmbulanceIcon = () => {
  return L.divIcon({
    className: 'custom-ambulance-marker',
    html: `<div style="
      background-color: #DC2626;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 3px solid #FFFFFF;
      box-shadow: 0 0 20px rgba(220, 38, 38, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      animation: bounce 1s infinite alternate;
    ">🚑</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -19]
  });
};

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2 && center[0] && center[1]) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

export default function MapView({ userLocation, hospitals = [], ambulanceLocation = null, onSelectHospital, height = '250px' }) {
  const centerLat = userLocation?.lat || 12.9716;
  const centerLng = userLocation?.lng || 77.5946;

  // Build Polyline path points from hospital/ambulance to patient
  const targetHospital = hospitals[0];
  const polylinePositions = [];
  if (ambulanceLocation && ambulanceLocation.lat && userLocation && userLocation.lat) {
    polylinePositions.push([ambulanceLocation.lat, ambulanceLocation.lng]);
    polylinePositions.push([userLocation.lat, userLocation.lng]);
  } else if (targetHospital && targetHospital.lat && userLocation && userLocation.lat) {
    polylinePositions.push([targetHospital.lat, targetHospital.lng]);
    polylinePositions.push([userLocation.lat, userLocation.lng]);
  }

  return (
    <div style={{ height, width: '100%', borderRadius: '16px', overflow: 'hidden', marginBottom: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 14px -2px rgba(15, 23, 42, 0.06)' }}>
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={12}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <RecenterMap center={[centerLat, centerLng]} />
        
        {/* OpenStreetMap CartoDB Voyager Clean Tile Layer */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        {/* Connecting Route Line (Polyline) */}
        {polylinePositions.length === 2 && (
          <Polyline
            positions={polylinePositions}
            pathOptions={{ color: '#DC2626', weight: 4, opacity: 0.8, dashArray: '8, 8' }}
          />
        )}

        {/* Patient Emergency Location Marker */}
        {userLocation && userLocation.lat && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={createUserIcon()}>
            <Popup>
              <div style={{ padding: '2px', textAlign: 'center' }}>
                <strong style={{ color: '#2563EB', fontSize: '13px' }}>Patient Emergency Location 📍</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#64748B' }}>
                  GPS: {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Hospital Pins */}
        {hospitals.map((h, idx) => (
          <Marker
            key={h.id || idx}
            position={[h.lat, h.lng]}
            icon={createHospitalIcon(h.rank || idx + 1)}
            eventHandlers={{
              click: () => onSelectHospital && onSelectHospital(h),
            }}
          >
            <Popup>
              <div style={{ padding: '4px', maxWidth: '200px' }}>
                <strong style={{ color: '#DC2626', fontSize: '13px' }}>#{h.rank || idx + 1} {h.name}</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#475569' }}>📍 {h.address}</p>
                <div style={{ marginTop: '6px', fontSize: '11px', display: 'flex', gap: '8px', color: '#0F172A', fontWeight: 600 }}>
                  <span>🛏️ {h.available_beds} Beds</span>
                  <span>🚑 {h.distance_km}km ({h.eta_minutes}m)</span>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Live Ambulance Marker */}
        {ambulanceLocation && (
          <Marker position={[ambulanceLocation.lat, ambulanceLocation.lng]} icon={createAmbulanceIcon()}>
            <Popup>
              <div style={{ padding: '2px', textAlign: 'center' }}>
                <strong style={{ color: '#DC2626', fontSize: '13px' }}>🚑 Live Ambulance En Route</strong>
                <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#475569' }}>Vehicle KA-05-AM-8842</p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
