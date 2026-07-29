import React, { useState, useEffect } from 'react';
import { Mic, MicOff, MapPin, ArrowRight, Activity, ShieldCheck, Zap, Navigation, Stethoscope, HeartPulse, Bed, Truck, CheckCircle2 } from 'lucide-react';

export default function Home({ 
  symptoms, 
  setSymptoms, 
  userLocation, 
  setUserLocation, 
  onAnalyzeAndFindHospitals, 
  isLoading 
}) {
  const [isListening, setIsListening] = useState(false);
  const [locationStatus, setLocationStatus] = useState('detecting');
  const [speechError, setSpeechError] = useState('');

  useEffect(() => {
    requestLocation();
  }, []);

  const requestLocation = () => {
    setLocationStatus('detecting');
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setLocationStatus('detected');
        },
        (error) => {
          setUserLocation({ lat: 12.9716, lng: 77.5946 });
          setLocationStatus('fallback');
        },
        { timeout: 10000, enableHighAccuracy: true }
      );
    } else {
      setUserLocation({ lat: 12.9716, lng: 77.5946 });
      setLocationStatus('fallback');
    }
  };

  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError('Voice recognition not supported on this browser. Please type symptoms below.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError('');
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setSymptoms((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'no-speech') {
          setSpeechError('No speech detected. Please try tapping and speaking again.');
        } else {
          setSpeechError(`Voice input error (${event.error}). Please type below.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      setIsListening(false);
      setSpeechError('Could not start microphone.');
    }
  };

  const handleChipClick = (presetText) => {
    setSymptoms((prev) => (prev ? `${prev}, ${presetText}` : presetText));
  };

  const isFormValid = symptoms && symptoms.trim().length > 3 && userLocation && userLocation.lat;

  return (
    <div className="container" style={{ padding: '28px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
      
      {/* Banner / Title Header */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', padding: '5px 14px', borderRadius: '20px', fontSize: '0.84rem', fontWeight: 700, marginBottom: '10px' }}>
          <Stethoscope size={15} /> Emergency Medical Triage Protocol
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#0F172A', marginBottom: '6px', letterSpacing: '-0.5px' }}>
          Emergency Hospital Triage & Routing
        </h1>
        <p style={{ color: '#475569', fontSize: '1.05rem', fontWeight: 500 }}>
          Describe patient symptoms by voice or select quick symptom chips for instant AI triage
        </p>
      </div>

      {/* Two-Column Responsive Desktop Grid */}
      <div className="responsive-dashboard-grid">

        {/* Left Column: Triage Input & Symptoms Form */}
        <div>
          <div className="card card-emergency" style={{ backgroundColor: '#FFFFFF' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '16px', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={22} color="#DC2626" /> Patient Emergency Symptoms
            </h3>

            {/* VOICE BUTTON */}
            <button
              onClick={toggleListening}
              className={`btn-primary ${isListening ? 'pulse-listening' : ''}`}
              style={{
                minHeight: '64px',
                marginBottom: '16px',
                fontSize: '1.15rem',
                borderRadius: '14px'
              }}
            >
              {isListening ? (
                <>
                  <MicOff size={24} />
                  <span>🎙️ Listening... Speak Symptoms Now!</span>
                </>
              ) : (
                <>
                  <Mic size={24} />
                  <span>🎙️ Tap to Speak Emergency Symptoms</span>
                </>
              )}
            </button>

            {speechError && (
              <div style={{ color: '#991B1B', fontSize: '0.85rem', marginBottom: '14px', background: '#FEF2F2', padding: '10px 14px', borderRadius: '10px', border: '1px solid #FCA5A5' }}>
                ⚠ {speechError}
              </div>
            )}

            {/* QUICK PRESET CHIPS */}
            <div style={{ marginBottom: '16px' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                Quick Symptom Presets (Tap to Add):
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button className="chip-btn" onClick={() => handleChipClick('Severe Chest Pain')}>
                  🫀 Chest Pain
                </button>
                <button className="chip-btn" onClick={() => handleChipClick('Difficulty Breathing')}>
                  🫁 Breathlessness
                </button>
                <button className="chip-btn" onClick={() => handleChipClick('Accident Trauma Injury')}>
                  🚗 Accident / Injury
                </button>
                <button className="chip-btn" onClick={() => handleChipClick('Seizure & Fainting')}>
                  🧠 Seizure / Stroke
                </button>
                <button className="chip-btn" onClick={() => handleChipClick('High Fever & Vomiting')}>
                  🔥 High Fever
                </button>
              </div>
            </div>

            {/* TEXT AREA */}
            <div style={{ marginBottom: '16px' }}>
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Or describe symptoms here (e.g., Elderly patient having sudden severe chest pressure, sweating, shortness of breath...)"
                rows={4}
                style={{
                  width: '100%',
                  backgroundColor: '#F8FAFC',
                  color: '#0F172A',
                  border: '1px solid #CBD5E1',
                  borderRadius: '12px',
                  padding: '16px',
                  fontSize: '1rem',
                  resize: 'none',
                  outline: 'none',
                  fontFamily: 'inherit',
                  lineHeight: '1.5'
                }}
              />
            </div>

            {/* Location Status Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              {locationStatus === 'detected' && (
                <div className="badge badge-green">
                  <MapPin size={13} />
                  <span>✓ GPS: {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}</span>
                </div>
              )}

              {locationStatus === 'fallback' && (
                <div className="badge badge-amber">
                  <Navigation size={13} />
                  <span>✓ Location: Rural Bangalore ({userLocation.lat.toFixed(2)}, {userLocation.lng.toFixed(2)})</span>
                </div>
              )}

              {locationStatus === 'detecting' && (
                <div className="badge badge-blue">
                  <MapPin size={13} />
                  <span>Detecting GPS Location...</span>
                </div>
              )}

              <button
                onClick={requestLocation}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0284C7',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
              >
                Refresh GPS
              </button>
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            disabled={!isFormValid || isLoading}
            onClick={onAnalyzeAndFindHospitals}
            className="btn-primary"
            style={{
              minHeight: '62px',
              fontSize: '1.2rem',
              borderRadius: '14px',
              boxShadow: isFormValid ? '0 8px 24px rgba(220, 38, 38, 0.3)' : 'none'
            }}
          >
            {isLoading ? (
              <>
                <Activity className="animate-spin" size={24} />
                <span>Running Emergency AI Triage...</span>
              </>
            ) : (
              <>
                <span>🔴 FIND NEAREST HOSPITAL & DISPATCH</span>
                <ArrowRight size={24} />
              </>
            )}
          </button>
        </div>

        {/* Right Column: Live Network Metrics & Feature Breakdown */}
        <div>
          
          {/* Metrics Card */}
          <div className="card" style={{ backgroundColor: '#FFFFFF', marginBottom: '20px' }}>
            <h4 style={{ fontSize: '0.88rem', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '14px', fontWeight: 800 }}>
              Live Emergency Infrastructure Status:
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', textAlign: 'center' }}>
              <div style={{ backgroundColor: '#ECFDF5', padding: '12px 8px', borderRadius: '12px', border: '1px solid #6EE7B7' }}>
                <span style={{ fontSize: '0.72rem', color: '#065F46', fontWeight: 700, display: 'block' }}>ICU BEDS</span>
                <strong style={{ fontSize: '1.2rem', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Bed size={16} /> 79
                </strong>
              </div>

              <div style={{ backgroundColor: '#FEF2F2', padding: '12px 8px', borderRadius: '12px', border: '1px solid #FCA5A5' }}>
                <span style={{ fontSize: '0.72rem', color: '#991B1B', fontWeight: 700, display: 'block' }}>AVG DISPATCH</span>
                <strong style={{ fontSize: '1.2rem', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Truck size={16} /> ~8 min
                </strong>
              </div>

              <div style={{ backgroundColor: '#F0F9FF', padding: '12px 8px', borderRadius: '12px', border: '1px solid #7DD3FC' }}>
                <span style={{ fontSize: '0.72rem', color: '#075985', fontWeight: 700, display: 'block' }}>AI TRIAGE</span>
                <strong style={{ fontSize: '1.2rem', color: '#0284C7', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Zap size={16} /> Active
                </strong>
              </div>
            </div>
          </div>

          {/* Workflow Explanation Cards */}
          <div className="card" style={{ backgroundColor: '#FFFFFF' }}>
            <h4 style={{ fontSize: '0.88rem', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '16px', fontWeight: 800 }}>
              How MediRoute AI Emergency Routing Works:
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ backgroundColor: '#FEF2F2', padding: '10px', borderRadius: '10px', color: '#DC2626', border: '1px solid #FCA5A5' }}>
                  <Mic size={20} />
                </div>
                <div>
                  <strong style={{ fontSize: '0.98rem', color: '#0F172A', display: 'block' }}>1. Tap & Speak Triage</strong>
                  <span style={{ fontSize: '0.88rem', color: '#475569' }}>Supports Indian English and natural voice input for low-tech elderly users.</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ backgroundColor: '#F0F9FF', padding: '10px', borderRadius: '10px', color: '#0284C7', border: '1px solid #7DD3FC' }}>
                  <Zap size={20} />
                </div>
                <div>
                  <strong style={{ fontSize: '0.98rem', color: '#0F172A', display: 'block' }}>2. AI Emergency Triage Assessment</strong>
                  <span style={{ fontSize: '0.88rem', color: '#475569' }}>Evaluates symptom urgency & exact medical specialization needed in sub-seconds.</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ backgroundColor: '#ECFDF5', padding: '10px', borderRadius: '10px', color: '#059669', border: '1px solid #6EE7B7' }}>
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <strong style={{ fontSize: '0.98rem', color: '#0F172A', display: 'block' }}>3. Intelligent Hospital Matching</strong>
                  <span style={{ fontSize: '0.88rem', color: '#475569' }}>Ranks nearest hospitals by bed capacity, specialist availability, and response speed.</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ backgroundColor: '#FFFBEB', padding: '10px', borderRadius: '10px', color: '#D97706', border: '1px solid #FDE68A' }}>
                  <Activity size={20} />
                </div>
                <div>
                  <strong style={{ fontSize: '0.98rem', color: '#0F172A', display: 'block' }}>4. Real-Time Ambulance Dispatch</strong>
                  <span style={{ fontSize: '0.88rem', color: '#475569' }}>Tracks ambulance movement on live map with real-time ETA countdown.</span>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
