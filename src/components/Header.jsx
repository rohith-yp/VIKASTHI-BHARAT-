import React from 'react';
import { History as HistoryIcon, Home as HomeIcon, PhoneCall, MapPin } from 'lucide-react';

export default function Header({ currentPage, setCurrentPage }) {
  return (
    <header className="header">
      <div className="container">
        <div className="header-inner">
          {/* Logo & Title */}
          <div 
            className="header-title" 
            onClick={() => setCurrentPage('home')}
            style={{ cursor: 'pointer' }}
          >
            <div style={{ backgroundColor: '#FEF2F2', padding: '10px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #FCA5A5' }}>
              <span style={{ fontSize: '1.5rem' }}>🚑</span>
            </div>
            <div>
              <span style={{ color: '#0F172A', fontWeight: 900, fontSize: '1.45rem' }}>MediRoute</span>
              <span style={{ color: '#DC2626', fontWeight: 900, fontSize: '1.45rem', marginLeft: '3px' }}>AI</span>
              <div style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600, marginTop: '-3px' }}>
                Rural Healthcare Emergency Routing System
              </div>
            </div>
          </div>

          {/* Center Emergency Badge (Desktop View) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="mobile-hide" style={{ alignItems: 'center', gap: '6px', backgroundColor: '#FEF2F2', padding: '6px 14px', borderRadius: '20px', border: '1px solid #FCA5A5', color: '#991B1B', fontSize: '0.84rem', fontWeight: 700 }}>
              <PhoneCall size={14} color="#DC2626" />
              <span>National Hotline: 108 / 112</span>
            </div>

            {currentPage !== 'history' ? (
              <button 
                className="btn-outline" 
                onClick={() => setCurrentPage('history')}
                style={{ minHeight: '40px', padding: '0 16px', fontSize: '0.88rem', borderRadius: '10px' }}
              >
                <HistoryIcon size={16} color="#475569" /> History
              </button>
            ) : (
              <button 
                className="btn-outline" 
                onClick={() => setCurrentPage('home')}
                style={{ minHeight: '40px', padding: '0 16px', fontSize: '0.88rem', borderRadius: '10px' }}
              >
                <HomeIcon size={16} color="#475569" /> Home
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
