import React, { useEffect, useState } from 'react';
import { ArrowLeft, Star, MapPin, Phone, Bed, Truck, AlertTriangle, ChevronRight, Volume2, VolumeX, Sparkles } from 'lucide-react';
import MapView from './MapView';
import { speakText, stopSpeech } from '../services/speech';

export default function Results({
  analysis,
  hospitals = [],
  userLocation,
  reasoning,
  onBack,
  onSelectHospital
}) {
  const [isAudioMuted, setIsAudioMuted] = useState(false);

  const severity = analysis?.severity || 3;
  const specialization = analysis?.recommended_specialization || 'emergency';
  const category = analysis?.medical_category || 'General Emergency';
  const urgency = analysis?.suggested_urgency || 'Immediate medical evaluation recommended';

  const topHospital = hospitals[0];

  useEffect(() => {
    if (topHospital && !isAudioMuted) {
      const speechMessage = `I have found ${hospitals.length} recommended hospitals for your emergency. The top recommendation is ${topHospital.name}, which is ${topHospital.distance_km} kilometers away with an estimated arrival time of ${topHospital.eta_minutes} minutes. Please select a hospital to dispatch your ambulance immediately.`;
      speakText(speechMessage);
    }

    return () => {
      stopSpeech();
    };
  }, [hospitals]);

  const toggleAudio = () => {
    if (isAudioMuted) {
      setIsAudioMuted(false);
      if (topHospital) {
        speakText(`Top recommendation: ${topHospital.name}, ${topHospital.distance_km} kilometers away, estimated arrival time ${topHospital.eta_minutes} minutes. Please choose a hospital.`);
      }
    } else {
      setIsAudioMuted(true);
      stopSpeech();
    }
  };

  const getSeverityBadgeClass = (sev) => {
    if (sev >= 4) return 'badge-red';
    if (sev === 3) return 'badge-amber';
    return 'badge-green';
  };

  return (
    <div className="container" style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>

      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <button
          onClick={() => {
            stopSpeech();
            onBack();
          }}
          className="btn-outline"
          style={{ width: 'auto', minHeight: '38px', padding: '0 14px', fontSize: '0.85rem', borderRadius: '10px' }}
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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
            <span>{isAudioMuted ? 'Muted' : 'AI Voice On'}</span>
          </button>

          <div className={`badge ${getSeverityBadgeClass(severity)}`} style={{ padding: '6px 14px', fontSize: '0.88rem' }}>
            <AlertTriangle size={14} /> Severity: {severity}/5 ({severity >= 4 ? 'CRITICAL' : 'URGENT'})
          </div>
        </div>
      </div>

      {/* AI Triage Banner */}
      <div className="card" style={{ borderLeft: '5px solid #DC2626', backgroundColor: '#FEF2F2', padding: '16px 20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
          <span style={{ fontSize: '0.8rem', color: '#991B1B', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Sparkles size={14} color="#DC2626" /> AI Emergency Triage Analysis
          </span>
          <span className="badge badge-amber" style={{ fontSize: '0.75rem' }}>
            Category: {category}
          </span>
        </div>

        <h4 style={{ fontSize: '1.1rem', color: '#0F172A', fontWeight: 800, marginBottom: '4px' }}>
          Recommended Specialization: <span style={{ color: '#2563EB' }}>{specialization.toUpperCase()}</span>
        </h4>
        <p style={{ fontSize: '0.9rem', color: '#334155' }}>
          {urgency}
        </p>

        {analysis?.key_concerns && analysis.key_concerns.length > 0 && (
          <div style={{ marginTop: '10px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {analysis.key_concerns.map((concern, idx) => (
              <span key={idx} style={{ fontSize: '0.78rem', background: '#FFFFFF', padding: '3px 10px', borderRadius: '6px', color: '#475569', border: '1px solid #FCA5A5', fontWeight: 600 }}>
                • {concern}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Responsive Grid */}
      <div className="responsive-results-grid">
        
        {/* Map & Strategy */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
              📍 Live Hospital Map
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 700 }}>
              {hospitals.length} Optimal Matches
            </span>
          </div>

          <MapView
            userLocation={userLocation}
            hospitals={hospitals}
            onSelectHospital={onSelectHospital}
            height="260px"
          />

          {reasoning && (
            <div style={{ fontSize: '0.84rem', color: '#475569', fontStyle: 'italic', marginTop: '12px', background: '#F8FAFC', padding: '12px 16px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              🧠 <strong>AI Optimization Strategy:</strong> {reasoning}
            </div>
          )}
        </div>

        {/* Hospital Cards List */}
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', marginBottom: '14px' }}>
            Recommended Hospitals (Select to Dispatch)
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {hospitals.map((hospital, idx) => (
              <div
                key={hospital.id || idx}
                className="card"
                style={{
                  borderColor: idx === 0 ? '#DC2626' : '#E2E8F0',
                  boxShadow: idx === 0 ? '0 8px 25px rgba(220, 38, 38, 0.12)' : 'var(--shadow-sm)',
                  backgroundColor: '#FFFFFF'
                }}
              >
                {/* Rank + Name + Rating */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      style={{
                        backgroundColor: idx === 0 ? '#DC2626' : '#2563EB',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        width: '34px',
                        height: '34px',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      #{hospital.rank || idx + 1}
                    </span>
                    <div>
                      <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                        {hospital.name}
                      </h4>
                      <div style={{ fontSize: '0.84rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <MapPin size={14} color="#DC2626" />
                        <span>{hospital.address}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: '#FFFBEB', padding: '4px 8px', borderRadius: '6px', color: '#D97706', fontSize: '0.88rem', fontWeight: 800, border: '1px solid #FDE68A' }}>
                    <Star size={14} fill="#D97706" />
                    <span>{hospital.rating}</span>
                  </div>
                </div>

                {/* Metrics Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: '8px',
                    backgroundColor: '#F8FAFC',
                    padding: '12px',
                    borderRadius: '10px',
                    marginBottom: '14px',
                    textAlign: 'center',
                    border: '1px solid #E2E8F0'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', display: 'block', fontWeight: 700 }}>DISTANCE / ETA</span>
                    <strong style={{ fontSize: '0.98rem', color: '#DC2626' }}>
                      {hospital.distance_km} km (~{hospital.eta_minutes} min)
                    </strong>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', display: 'block', fontWeight: 700 }}>BEDS</span>
                    <strong style={{ fontSize: '0.98rem', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                      <Bed size={14} /> {hospital.available_beds}
                    </strong>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', display: 'block', fontWeight: 700 }}>AMBULANCES</span>
                    <strong style={{ fontSize: '0.98rem', color: '#0284C7', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                      <Truck size={14} /> {hospital.ambulance_count}
                    </strong>
                  </div>
                </div>

                {/* Specialization Pills */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                  {hospital.specializations.map((spec, sIdx) => {
                    const isMatch = spec.toLowerCase().includes(specialization.toLowerCase());
                    return (
                      <span
                        key={sIdx}
                        style={{
                          fontSize: '0.78rem',
                          padding: '4px 10px',
                          borderRadius: '12px',
                          fontWeight: 600,
                          backgroundColor: isMatch ? '#ECFDF5' : '#F1F5F9',
                          color: isMatch ? '#065F46' : '#475569',
                          border: isMatch ? '1px solid #6EE7B7' : '1px solid transparent'
                        }}
                      >
                        {spec}
                      </span>
                    );
                  })}
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '10px' }}>
                  <a
                    href={`tel:${hospital.phone}`}
                    className="btn-outline"
                    style={{ textDecoration: 'none', color: '#0F172A', minHeight: '46px', borderRadius: '10px' }}
                  >
                    <Phone size={16} color="#059669" />
                    <span>Call Phone</span>
                  </a>

                  <button
                    onClick={() => {
                      stopSpeech();
                      onSelectHospital(hospital);
                    }}
                    className="btn-primary"
                    style={{ minHeight: '46px', fontSize: '0.98rem', borderRadius: '10px' }}
                  >
                    <span>Select & Dispatch →</span>
                  </button>
                </div>

              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
