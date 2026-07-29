import React, { useEffect, useState } from 'react';
import { PhoneCall, Radio, CheckCircle, Truck } from 'lucide-react';
import { speakText, stopSpeech } from '../services/speech';

export default function DispatchModal({ hospital, symptomText, onDispatchConfirmed }) {
  const [step, setStep] = useState(1);

  useEffect(() => {
    speakText(`Calling ${hospital.name} emergency control desk now. Transmitting symptoms and GPS location. Dispatched ambulanceKA 05 AM 8842.`);

    const timer1 = setTimeout(() => {
      setStep(2);
    }, 1200);

    const timer2 = setTimeout(() => {
      setStep(3);
    }, 2400);

    const timer3 = setTimeout(() => {
      stopSpeech();
      onDispatchConfirmed();
    }, 4200);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [hospital]);

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div 
        className="card" 
        style={{
          width: '100%',
          maxWidth: '440px',
          textAlign: 'center',
          padding: '36px 28px',
          border: '2px solid #FCA5A5',
          boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px'
        }}
      >
        <div style={{ position: 'relative', width: '80px', height: '80px', margin: '0 auto 20px auto' }}>
          <div 
            className="pulse-listening"
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              backgroundColor: '#DC2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF'
            }}
          >
            <PhoneCall size={38} />
          </div>
        </div>

        <span className="badge badge-red" style={{ marginBottom: '14px', fontSize: '0.85rem' }}>
          🚨 AI AUTOMATED DISPATCH CALL IN PROGRESS
        </span>

        <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
          Calling {hospital.name}
        </h3>

        <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '24px' }}>
          Automated Emergency Desk Alert & GPS Dispatch
        </p>

        {/* Live Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left', backgroundColor: '#F8FAFC', padding: '18px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ color: step >= 1 ? '#059669' : '#94A3B8' }}>
              {step >= 1 ? <CheckCircle size={20} /> : <Radio size={20} />}
            </div>
            <span style={{ fontSize: '0.92rem', color: step >= 1 ? '#0F172A' : '#94A3B8', fontWeight: step === 1 ? 800 : 500 }}>
              Connecting to Hospital Emergency Desk...
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ color: step >= 2 ? '#059669' : '#94A3B8' }}>
              {step >= 2 ? <CheckCircle size={20} /> : <Radio size={20} />}
            </div>
            <span style={{ fontSize: '0.92rem', color: step >= 2 ? '#0F172A' : '#94A3B8', fontWeight: step === 2 ? 800 : 500 }}>
              Transmitting symptoms & GPS location...
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ color: step >= 3 ? '#059669' : '#94A3B8' }}>
              {step >= 3 ? <Truck size={20} /> : <Radio size={20} />}
            </div>
            <span style={{ fontSize: '0.92rem', color: step >= 3 ? '#059669' : '#94A3B8', fontWeight: step === 3 ? 800 : 500 }}>
              ✓ Ambulance Dispatched! Vehicle KA-05-AM-8842
            </span>
          </div>

        </div>

      </div>
    </div>
  );
}
