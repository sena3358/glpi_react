import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { loginGLPI } from '../services/fetchGLPI';

export default function TestPage() {
  const [loadTime, setLoadTime] = useState('0.00ms');
  const [isTokenLoading, setIsTokenLoading] = useState(false);
  const [messageToken, setMessageToken] = useState('');

  useEffect(() => {
    const start = performance.now();
    // Simulate a tiny render cycle measurement
    requestAnimationFrame(() => {
      const end = performance.now();
      setLoadTime(`${(end - start).toFixed(2)}ms`);
    });
  }, []);

  const handlerefreshToken = async () => {
    setIsTokenLoading(true);
    try {
      await loginGLPI();
      setMessageToken("Token bien rafraichie");
    } catch (error) {
      setMessageToken(error);
    }
    setIsTokenLoading(false);
  };


  return (
    <>
      <div className="page-container">
        <div className="glass-card" style={{ textAlign: 'left' }}>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="badge-live">
              <span className="badge-dot"></span>
              Live Routing Active
            </div>

            <span style={{ fontSize: '14px', fontFamily: 'var(--mono)', color: 'var(--text)' }}>
              PATH: #/test
            </span>

            <button onClick={handlerefreshToken}>
              {isTokenLoading ? (
                <span>Chargement du token...</span>
              ) : (
                <span>Refresh token</span>
              )}
            </button>
            <p>
              {messageToken ? (
                messageToken
              ) : (
                <></>
              )}
            </p>
          </div>

          <h1 className="gradient-title" style={{ margin: '8px 0 16px 0' }}>Diagnostics & Testing</h1>

          <p style={{ color: 'var(--text)', marginBottom: '32px', fontSize: '16px', lineHeight: 1.5 }}>
            You have successfully routed to this page! Because client-side routing is used, this transition was executed instantaneously without reloading any assets, stylesheets, or scripts.
          </p>

          <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', color: 'var(--text-h)' }}>Route Metadata</h3>
          <div className="telemetry-grid">
            <div className="telemetry-card">
              <div className="telemetry-label">Active Route</div>
              <div className="telemetry-value" style={{ color: 'var(--accent)' }}>/test</div>
            </div>
            <div className="telemetry-card">
              <div className="telemetry-label">Transition Speed</div>
              <div className="telemetry-value">{loadTime}</div>
            </div>
            <div className="telemetry-card">
              <div className="telemetry-label">Router Protocol</div>
              <div className="telemetry-value">HashChangeEvent</div>
            </div>
          </div>

          <div style={{ marginTop: '40px' }}>
            <Link to="/" className="btn-nav btn-secondary">
              <svg
                className="arrow-left"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
              ← Return to Home Page
            </Link>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{
        __html: `
            
        `}} />
    </>
  );
}
