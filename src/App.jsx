import React, { useState } from 'react';
import Header from './components/Header';
import Home from './components/Home';
import Results from './components/Results';
import Tracking from './components/Tracking';
import History from './components/History';
import DispatchModal from './components/DispatchModal';
import { analyzeSymptoms, rankHospitals, sendEmergencyAlert } from './services/api';
import { saveEmergencyRecord } from './services/firebase';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home'); // 'home' | 'results' | 'tracking' | 'history'
  const [symptoms, setSymptoms] = useState('');
  const [userLocation, setUserLocation] = useState({ lat: 12.9716, lng: 77.5946 });
  
  const [analysis, setAnalysis] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [reasoning, setReasoning] = useState('');
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [isDispatching, setIsDispatching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Step 1 & 2: Analyze symptoms via Mistral, rank hospitals via Groq
  const handleAnalyzeAndFindHospitals = async () => {
    if (!symptoms || symptoms.trim().length === 0) return;

    setIsLoading(true);
    try {
      // 1. Analyze symptoms with Mistral API
      const analyzeRes = await analyzeSymptoms(
        symptoms,
        userLocation.lat,
        userLocation.lng
      );
      const triage = analyzeRes.analysis || {};
      setAnalysis(triage);

      // 2. Rank hospitals with Groq API
      const rankRes = await rankHospitals(
        triage.severity || 3,
        triage.recommended_specialization || 'emergency',
        userLocation.lat,
        userLocation.lng
      );

      setHospitals(rankRes.hospitals || []);
      setReasoning(rankRes.reasoning || '');
      
      // Navigate to Results page
      setCurrentPage('results');
    } catch (error) {
      console.error('Failed to run emergency analysis:', error);
      alert('Error connecting to emergency routing service. Please check server logs.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Trigger automated AI call modal when hospital is selected
  const handleSelectHospital = (hospital) => {
    setSelectedHospital(hospital);
    setIsDispatching(true); // Triggers DispatchModal overlay
  };

  // Step 4: Dispatch confirmed after AI call animation finishes
  const handleDispatchConfirmed = async () => {
    setIsDispatching(false);

    try {
      await sendEmergencyAlert({
        hospital_id: selectedHospital?.id,
        hospital_name: selectedHospital?.name,
        symptom_text: symptoms,
        patient_name: 'Rural Patient',
        user_lat: userLocation.lat,
        user_lng: userLocation.lng
      });
    } catch (e) {
      console.warn('Alert endpoint warning:', e);
    }

    setCurrentPage('tracking');
  };

  // Step 5: Complete emergency & save record to Firebase / localStorage
  const handleCompleteEmergency = async () => {
    try {
      await saveEmergencyRecord({
        symptom_text: symptoms,
        hospital_id: selectedHospital?.id,
        hospital_name: selectedHospital?.name,
        severity: analysis?.severity,
        specialization: analysis?.recommended_specialization,
        user_location: userLocation,
        status: '✓ Completed'
      });
    } catch (err) {
      console.error('Error saving emergency record:', err);
    }

    setCurrentPage('history');
  };

  // Restart flow
  const handleNewEmergency = () => {
    setSymptoms('');
    setAnalysis(null);
    setHospitals([]);
    setSelectedHospital(null);
    setIsDispatching(false);
    setCurrentPage('home');
  };

  return (
    <div id="root">
      <Header currentPage={currentPage} setCurrentPage={setCurrentPage} />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {currentPage === 'home' && (
          <Home
            symptoms={symptoms}
            setSymptoms={setSymptoms}
            userLocation={userLocation}
            setUserLocation={setUserLocation}
            onAnalyzeAndFindHospitals={handleAnalyzeAndFindHospitals}
            isLoading={isLoading}
          />
        )}

        {currentPage === 'results' && (
          <Results
            analysis={analysis}
            hospitals={hospitals}
            userLocation={userLocation}
            reasoning={reasoning}
            onBack={() => setCurrentPage('home')}
            onSelectHospital={handleSelectHospital}
          />
        )}

        {currentPage === 'tracking' && (
          <Tracking
            selectedHospital={selectedHospital}
            userLocation={userLocation}
            analysis={analysis}
            onCompleteEmergency={handleCompleteEmergency}
          />
        )}

        {currentPage === 'history' && (
          <History
            onNewEmergency={handleNewEmergency}
          />
        )}
      </main>

      {/* AI Automated Call Overlay Modal */}
      {isDispatching && selectedHospital && (
        <DispatchModal
          hospital={selectedHospital}
          symptomText={symptoms}
          onDispatchConfirmed={handleDispatchConfirmed}
        />
      )}

      <footer style={{ 
        padding: '20px 24px', 
        textAlign: 'center', 
        borderTop: '1px solid #E2E8F0', 
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '4px' }}>
            🚑 MediRoute AI
          </span>
          <span style={{ color: '#CBD5E1' }}>•</span>
          <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>
            Rural Healthcare Emergency Triage Platform
          </span>
          <span style={{ color: '#CBD5E1' }}>•</span>
          <span style={{ fontSize: '0.78rem', backgroundColor: '#ECFDF5', color: '#065F46', padding: '3px 10px', borderRadius: '12px', fontWeight: 700, border: '1px solid #6EE7B7' }}>
            ✓ Smart AI Routing Active
          </span>
        </div>

        <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
          🚨 Emergency Hotline: Dial <strong>108 / 112</strong> for immediate medical assistance across India.
        </div>
      </footer>
    </div>
  );
}
