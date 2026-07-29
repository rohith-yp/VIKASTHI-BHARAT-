import React, { useState, useEffect } from 'react';
import { Phone, Share2, CheckCircle, Navigation, Shield, User, Truck, Clock, MapPin, HeartPulse, Volume2, VolumeX, ShieldAlert } from 'lucide-react';
import MapView from './MapView';
import { speakText, stopSpeech } from '../services/speech';

export default function Tracking({ 
  selectedHospital, 
  userLocation, 
  analysis,
  onCompleteEmergency 
}) {
  const [etaMinutes, setEtaMinutes] = useState(selectedHospital?.eta_minutes || 6);
  const [statusIndex, setStatusIndex] = useState(1);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [ambulancePos, setAmbulancePos] = useState({
    lat: selectedHospital ? selectedHospital.lat : 12.9351,
    lng: selectedHospital ? selectedHospital.lng : 77.6245
  });

  const category = analysis?.medical_category || 'general';
  const severity = analysis?.severity || 3;

  const statuses = [
    { label: 'DISPATCHED', color: 'badge-amber' },
    { label: 'ON THE WAY', color: 'badge-red' },
    { label: 'ARRIVING', color: 'badge-green' }
  ];

  const paramedicInfo = {
    vehicleNo: 'KA-05-AM-8842',
    name: 'Dr. Ramesh Gowda (Lead Paramedic)',
    phone: '9876543210'
  };

  const getFirstAidGuidelines = () => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('cardio') || cat.includes('heart')) {
      return [
        '🫀 Keep the patient seated upright in a comfortable position.',
        '👕 Loosen tight clothing around neck and chest area.',
        '🚫 Do NOT offer solid foods or large liquids.',
        '🧘 Stay calm, speak softly, and encourage slow deep breathing.'
      ];
    } else if (cat.includes('neuro') || cat.includes('stroke') || cat.includes('seizure')) {
      return [
        '🧠 Lay patient on their side (recovery position) if unconscious.',
        '🛌 Protect their head with a soft pillow or folded cloth.',
        '🚫 Do NOT restrain movement or force objects into mouth during a seizure.',
        '⏱️ Note exact time symptoms or seizure started.'
      ];
    } else if (cat.includes('trauma') || cat.includes('ortho') || cat.includes('bleed')) {
      return [
        '🩸 Apply firm, direct pressure to open wounds using clean cloth.',
        '🦴 Do NOT move fractured limb unless immediate danger exists.',
        '🧊 Keep patient warm with a blanket to prevent trauma shock.',
        '🚫 Avoid elevating head if spinal injury is suspected.'
      ];
    } else {
      return [
        '🛏️ Keep patient resting in a cool, quiet, ventilated area.',
        '💧 Provide small sips of water if conscious and able to swallow.',
        '🩺 Monitor breathing rate and pulse continually.',
        '📞 Keep phone line free for incoming paramedic calls.'
      ];
    }
  };

  const guidelines = getFirstAidGuidelines();

  useEffect(() => {
    if (!isAudioMuted) {
      speakText(`Ambulance dispatched from ${selectedHospital?.name}. Estimated arrival time is ${etaMinutes} minutes. Please follow the AI first-aid regulations on your screen to guide the patient.`);
    }

    return () => {
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (!selectedHospital || !userLocation) return;

    const uLat = userLocation.lat;
    const uLng = userLocation.lng;
    const hLat = selectedHospital.lat;
    const hLng = selectedHospital.lng;

    let step = 0;
    const totalSteps = 10;

    const interval = setInterval(() => {
      step += 1;
      const fraction = step / totalSteps;

      const currentLat = hLat + (uLat - hLat) * fraction;
      const currentLng = hLng + (uLng - hLng) * fraction;

      setAmbulancePos({ lat: currentLat, lng: currentLng });

      const newEta = Math.max(1, Math.round((selectedHospital.eta_minutes || 6) * (1 - fraction)));
      setEtaMinutes(newEta);

      if (step === 3 || step === 7 || step === 10) {
        if (!isAudioMuted) {
          if (step === 10) {
            speakText(`Ambulance is arriving now! Please assist the paramedic crew at your entrance.`);
          } else {
            speakText(`Ambulance location update: ${newEta} minutes remaining until arrival at your location. Please stay calm.`);
          }
        }
      }

      if (fraction >= 0.8) {
        setStatusIndex(2);
      } else if (fraction >= 0.3) {
        setStatusIndex(1);
      }

      if (step >= totalSteps) {
        clearInterval(interval);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [selectedHospital, userLocation, isAudioMuted]);

  const toggleAudio = () => {
    if (isAudioMuted) {
      setIsAudioMuted(false);
      speakText(`Audio updates enabled. Ambulance ${paramedicInfo.vehicleNo} is ${etaMinutes} minutes away.`);
    } else {
      setIsAudioMuted(true);
      stopSpeech();
    }
  };

  const handleShareLocation = () => {
    if (navigator.share) {
      navigator.share({
        title: 'MediRoute AI Emergency Tracking',
        text: `Ambulance dispatched from ${selectedHospital?.name}. Live location: https://maps.google.com/?q=${userLocation.lat},${userLocation.lng}`,
        url: window.location.href,
      }).catch((e) => console.log('Share canceled'));
    } else {
      navigator.clipboard.writeText(`Live Location: https://maps.google.com/?q=${userLocation.lat},${userLocation.lng}`);
      alert('📍 Emergency coordinates copied to clipboard!');
    }
  };

  return (
    <div className="container" style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>

      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            🚑 Ambulance Live Tracking
          </h2>
          <span style={{ fontSize: '0.84rem', color: '#059669', fontWeight: 700 }}>
            Dispatch Active • Vehicle {paramedicInfo.vehicleNo}
          </span>
        </div>

        <button
          onClick={toggleAudio}
          className="btn-outline"
          style={{
            width: 'auto',
            minHeight: '38px',
            padding: '0 12px',
            fontSize: '0.82rem',
            borderRadius: '10px',
            borderColor: isAudioMuted ? '#CBD5E1' : '#2563EB',
            color: isAudioMuted ? '#64748B' : '#2563EB'
          }}
        >
          {isAudioMuted ? <VolumeX size={16} /> : <Volume2 size={16} className="animate-pulse" />}
          <span>{isAudioMuted ? 'Voice Muted' : 'Live Voice Updates'}</span>
        </button>
      </div>

      {/* ETA & Status Card */}
      <div 
        className="card card-emergency" 
        style={{ 
          textAlign: 'center', 
          backgroundColor: '#FFFFFF',
          padding: '24px 16px',
          marginBottom: '20px'
        }}
      >
        <div style={{ fontSize: '0.8rem', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px', fontWeight: 800 }}>
          ESTIMATED TIME OF ARRIVAL
        </div>

        <div style={{ fontSize: '3.6rem', fontWeight: 900, color: '#DC2626', lineHeight: 1, margin: '8px 0' }}>
          {etaMinutes} <span style={{ fontSize: '1.3rem', color: '#0F172A', fontWeight: 700 }}>MIN</span>
        </div>

        {/* Status Pipeline */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '12px' }}>
          {statuses.map((st, idx) => (
            <div
              key={idx}
              className={`badge ${idx === statusIndex ? st.color : ''}`}
              style={{
                opacity: idx === statusIndex ? 1 : 0.4,
                border: idx === statusIndex ? undefined : '1px solid #CBD5E1',
                fontSize: '0.78rem'
              }}
            >
              {idx === statusIndex ? '● ' : ''}{st.label}
            </div>
          ))}
        </div>
      </div>

      {/* Responsive Grid */}
      <div className="responsive-results-grid">
        
        {/* Map & Dispatch Details */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
              📡 Live GPS Dispatch View
            </span>
            <span style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 700 }}>
              ● 5s Live Ping
            </span>
          </div>

          <MapView
            userLocation={userLocation}
            hospitals={selectedHospital ? [selectedHospital] : []}
            ambulanceLocation={ambulancePos}
            height="240px"
          />

          {/* Hospital & Crew Card */}
          <div className="card" style={{ marginTop: '14px', backgroundColor: '#FFFFFF' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748B', textTransform: 'uppercase', marginBottom: '6px', fontWeight: 800 }}>
              DISPATCHED HOSPITAL & CREW
            </div>

            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', marginBottom: '4px' }}>
              {selectedHospital?.name}
            </h4>
            <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <MapPin size={15} color="#DC2626" /> {selectedHospital?.address}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.88rem', color: '#0F172A', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <User size={16} color="#2563EB" /> {paramedicInfo.name}
              </div>
              <a
                href={`tel:${paramedicInfo.phone}`}
                style={{ color: '#059669', fontSize: '0.88rem', textDecoration: 'none', fontWeight: 800 }}
              >
                📞 Call Crew
              </a>
            </div>
          </div>
        </div>

        {/* AI First-Aid Guidelines Card */}
        <div>
          <div className="card" style={{ borderLeft: '5px solid #0284C7', backgroundColor: '#F0F9FF' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <HeartPulse size={24} color="#DC2626" className="animate-pulse" />
              <div>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  AI First-Aid Emergency Regulations
                </h4>
                <span style={{ fontSize: '0.8rem', color: '#0284C7', fontWeight: 700 }}>
                  Condition: {category.toUpperCase()} (Severity {severity}/5)
                </span>
              </div>
            </div>

            <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: '14px' }}>
              Follow these immediate safety regulations while waiting for the ambulance:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {guidelines.map((rule, rIdx) => (
                <div 
                  key={rIdx} 
                  style={{ 
                    backgroundColor: '#FFFFFF', 
                    padding: '12px 14px', 
                    borderRadius: '10px', 
                    border: '1px solid #BAE6FD',
                    fontSize: '0.9rem',
                    color: '#0F172A',
                    lineHeight: '1.4',
                    fontWeight: 500
                  }}
                >
                  {rule}
                </div>
              ))}
            </div>

            <div style={{ marginTop: '14px', fontSize: '0.8rem', color: '#64748B', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldAlert size={14} color="#D97706" /> Spoken audio updates will trigger on ETA milestones.
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '16px', marginBottom: '14px' }}>
            <button
              onClick={handleShareLocation}
              className="btn-outline"
              style={{ minHeight: '48px', fontSize: '0.92rem', borderRadius: '10px' }}
            >
              <Share2 size={16} color="#0284C7" />
              <span>Share Location</span>
            </button>

            <a
              href={`tel:${paramedicInfo.phone}`}
              className="btn-outline"
              style={{ textDecoration: 'none', color: '#0F172A', minHeight: '48px', fontSize: '0.92rem', borderRadius: '10px' }}
            >
              <Phone size={16} color="#059669" />
              <span>Call Paramedic</span>
            </a>
          </div>

          <button
            onClick={() => {
              stopSpeech();
              onCompleteEmergency();
            }}
            className="btn-primary"
            style={{ minHeight: '54px', backgroundColor: '#059669', borderRadius: '12px', boxShadow: '0 8px 24px rgba(5, 150, 105, 0.25)' }}
          >
            <CheckCircle size={20} />
            <span>✓ Reached Hospital / Complete</span>
          </button>
        </div>

      </div>

    </div>
  );
}
