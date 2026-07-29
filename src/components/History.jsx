import React, { useState, useEffect } from 'react';
import { PlusCircle, Clock, CheckCircle, FileText } from 'lucide-react';
import { getEmergencyHistory } from '../services/firebase';

export default function History({ onNewEmergency }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const records = await getEmergencyHistory();
      setHistory(records);
      setLoading(false);
    }
    loadData();
  }, []);

  const formatDate = (isoString) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoString || 'Recent';
    }
  };

  return (
    <div className="container" style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>

      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A' }}>
            📜 Emergency History
          </h2>
          <span style={{ fontSize: '0.85rem', color: '#64748B' }}>
            Past routing & hospital dispatch logs
          </span>
        </div>

        <button
          onClick={onNewEmergency}
          className="btn-primary"
          style={{ width: 'auto', minHeight: '40px', padding: '0 16px', fontSize: '0.88rem', borderRadius: '10px' }}
        >
          <PlusCircle size={16} /> 🚑 New Emergency
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748B' }}>
          Loading emergency history...
        </div>
      ) : history.length === 0 ? (
        <div 
          className="card" 
          style={{ 
            textAlign: 'center', 
            padding: '44px 24px', 
            marginTop: '20px', 
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <div style={{ backgroundColor: '#FEF2F2', padding: '16px', borderRadius: '50%', color: '#DC2626' }}>
            <FileText size={32} />
          </div>

          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
            No Emergency Records Logged
          </h3>
          
          <p style={{ fontSize: '0.9rem', color: '#475569', maxWidth: '300px' }}>
            When you complete an emergency routing, your session records will be securely logged here.
          </p>

          <button
            onClick={onNewEmergency}
            className="btn-primary"
            style={{ marginTop: '12px', width: 'auto', padding: '0 24px' }}
          >
            Start New Emergency Triage
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {history.map((item, idx) => (
            <div key={item.id || idx} className="card" style={{ padding: '20px', backgroundColor: '#FFFFFF' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '0.8rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                  <Clock size={13} /> {formatDate(item.timestamp)}
                </span>
                <span className="badge badge-green" style={{ fontSize: '0.78rem' }}>
                  <CheckCircle size={13} /> {item.status || '✓ Completed'}
                </span>
              </div>

              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>
                Hospital: {item.hospital_name || 'Emergency Center'}
              </h4>

              <div style={{ backgroundColor: '#F8FAFC', padding: '12px 14px', borderRadius: '10px', marginBottom: '10px', border: '1px solid #E2E8F0' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748B', display: 'block', marginBottom: '2px', fontWeight: 700 }}>
                  SYMPTOMS LOGGED:
                </span>
                <p style={{ fontSize: '0.9rem', color: '#0F172A', margin: 0, fontWeight: 500 }}>
                  "{item.symptom_text}"
                </p>
              </div>

              {item.severity && (
                <div style={{ display: 'flex', gap: '8px', fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>
                  <span>Severity: <strong style={{ color: '#DC2626' }}>{item.severity}/5</strong></span>
                  <span>|</span>
                  <span>Specialization: <strong style={{ color: '#2563EB' }}>{item.specialization}</strong></span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
