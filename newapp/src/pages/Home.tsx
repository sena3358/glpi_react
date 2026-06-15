import  { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  const [clickCount, setClickCount] = useState(0);

  return (
    <div className="page-container">
      <div className="glass-card">
        <div style={{ marginBottom: '24px' }}>
          <span style={{
            background: 'var(--accent-bg)',
            color: 'var(--accent)',
            padding: '6px 14px',
            borderRadius: '20px',
            fontSize: '14px',
            fontWeight: 600,
            border: '1px solid var(--accent-border)'
          }}>
            Vite + React Custom Router
          </span>
        </div>

        <h1 className="gradient-title">Client-Side Routing Demo</h1>
        
        <p className="subtitle">
          Experience fluid, single-page transitions using our custom lightweight Hash Router. 
          No full-page reloads, just pure state transitions.
        </p>

        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: '16px', 
          margin: '32px 0 16px 0',
          flexWrap: 'wrap'
        }}>
          <Link to="/test" className="btn-nav">
            Test Routing Page
            <svg 
              className="arrow-right" 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </Link>

          <Link to="/tickets" className="btn-nav" style={{ background: 'var(--accent)', color: '#000' }}>
            Voir les Tickets
          </Link>

          <Link to="/maintenance" className="btn-nav" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)', color: '#fff', boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)' }}>
            Maintenance & Réinitialisation
          </Link>

          <button 
            type="button"
            className="btn-nav btn-secondary"
            onClick={() => setClickCount(c => c + 1)}
          >
            Local Interaction Count: {clickCount}
          </button>
        </div>

        <div style={{ 
          marginTop: '40px', 
          paddingTop: '24px', 
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-around',
          textAlign: 'left'
        }}>
          <div>
            <h3 style={{ margin: '0 0 4px 0', color: 'var(--text-h)', fontSize: '16px' }}>Zero Dependency</h3>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--text)' }}>Built purely on React State & Context</p>
          </div>
          <div style={{ width: '1px', backgroundColor: 'var(--border)' }}></div>
          <div>
            <h3 style={{ margin: '0 0 4px 0', color: 'var(--text-h)', fontSize: '16px' }}>Hash Navigation</h3>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--text)' }}>Tracks browser history correctly</p>
          </div>
        </div>
      </div>
    </div>
  );
}
