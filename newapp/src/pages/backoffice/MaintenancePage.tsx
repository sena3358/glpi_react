import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MaintenanceService } from '../../services/MaintenanceService';

const MaintenancePage: React.FC = () => {
  const [endpoints, setEndpoints] = useState<string[]>([]);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<{ msg: string, type: 'info' | 'success' | 'error' }[]>([]);
  const [currentAction, setCurrentAction] = useState('');

  const addLog = (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setLogs(prev => [{ msg, type }, ...prev].slice(0, 80));
  };

  useEffect(() => {
    const loadConfig = async () => {
      setIsLoadingConfig(true);
      try {
        const list = await MaintenanceService.getReinitializationEndpoints();
        setEndpoints(list);
      } catch {
        addLog("Erreur lors du chargement des points d'entrée", 'error');
      } finally {
        setIsLoadingConfig(false);
      }
    };
    loadConfig();
  }, []);

  const handleReinitialize = async () => {
    if (endpoints.length === 0) {
      alert("Aucun endpoint configuré pour la réinitialisation.");
      return;
    }

    if (!window.confirm("ATTENTION : Êtes-vous sûr de vouloir réinitialiser GLPI ?\nCette opération supprimera l'historique complet (tickets, ordinateurs, lieux, documents, etc.).\nCette action est IRREVOCABLE.")) {
      return;
    }

    setIsDeleting(true);
    setStatus('processing');
    setProgress(0);
    setLogs([]);
    addLog("Démarrage de la réinitialisation...", 'info');

    try {
      await MaintenanceService.reinitialize(endpoints, (msg, prog, type) => {
        setCurrentAction(msg);
        setProgress(prog);
        addLog(msg, type || 'info');
      });
      addLog("GLPI réinitialisé avec succès", 'success');
      setProgress(100);
      setStatus('completed');
    } catch (error: unknown) {
      addLog(`Erreur : ${(error as Error).message}`, 'error');
      setStatus('error');
    } finally {
      setIsDeleting(false);
      setCurrentAction('');
    }
  };

  if (isLoadingConfig) {
    return (
      <div className="page-container bo-content">
        <div className="glass-card loading-card">
          <div className="loader"></div>
          <p>Chargement de la configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container bo-content">
      <div className="maintenance-container">
        <div className="maintenance-header">
          <h1>Maintenance GLPI</h1>
          <Link to="/" className="btn-secondary">
            Retour
          </Link>
        </div>

        <div className="main-card">
          <div className="card-header">
            <div>
              <h2>Réinitialisation de la base</h2>
              <p>Purge complète des données via l'API GLPI.</p>
            </div>
          </div>

          <div className="card-body">
            <div className="warning-box">
              <p>
                <strong>Zone de danger</strong><br />
                Cette action supprime tous les tickets, ordinateurs, périphériques,
                budgets, contrats et documents. Les utilisateurs systèmes et
                l'entité racine sont automatiquement préservés.
              </p>
            </div>

            {/* <h3 className="endpoints-title">
              Ordre de suppression ({endpoints.length} modules) :
            </h3> */}
            {/* <div className="endpoints-grid">
              {endpoints.map((endpoint, index) => (
                <div key={endpoint} className="endpoint-item">
                  <span className="endpoint-number">{index + 1}.</span>
                  <span>{endpoint}</span>
                </div>
              ))}
              {endpoints.length === 0 && (
                <p className="empty-message">Aucun endpoint configuré.</p>
              )}
            </div> */}
          </div>

          <div className="card-footer">
            <button
              disabled={isDeleting || endpoints.length === 0}
              onClick={handleReinitialize}
              className="btn-danger"
            >
              {isDeleting ? 'Réinitialisation en cours...' : 'Lancer la réinitialisation'}
            </button>
          </div>
        </div>

        {status !== 'idle' && (
          <div className={`progress-section ${status}`}>
            <div className="progress-header">
              <div className="progress-info">
                <div>
                  <span className="progress-label">Statut</span>
                  <div className="progress-state">
                    <span className="progress-state-text">
                      {status === 'processing' ? currentAction :
                        status === 'completed' ? 'Terminé' : 'Interrompu'}
                    </span>
                  </div>
                </div>
                <span className="progress-percentage">{progress}%</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>

            <div className="terminal-logs">
              {logs.map((log, i) => (
                <div key={i} className={`log-line ${log.type}`}>
                  <span className="log-time">[{new Date().toLocaleTimeString()}]</span>
                  <span>{log.msg}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        .page-container {
          max-width: 1200px;
          margin: 0 auto;
        }
        
        .maintenance-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .maintenance-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 16px;
          border-bottom: 1px solid #2d2d3a;
        }
        .maintenance-header h1 {
          margin: 0;
          font-size: 24px;
          color: #e5e7eb;
        }
        
        .btn-secondary {
          background: #2d2d3a;
          color: #e5e7eb;
          text-decoration: none;
          padding: 8px 20px;
          border-radius: 8px;
          font-size: 14px;
          border: 1px solid #3d3d4a;
        }
        .btn-secondary:hover {
          background: #3d3d4a;
        }
        
        .loading-card {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          height: 300px;
          gap: 20px;
          background: #1e1e2a;
          border-radius: 12px;
          border: 1px solid #2d2d3a;
        }
        .loader {
          width: 40px;
          height: 40px;
          border: 3px solid #2d2d3a;
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        .main-card {
          background: #1e1e2a;
          border: 1px solid #2d2d3a;
          border-radius: 12px;
          overflow: hidden;
        }
        
        .card-header {
          padding: 24px 30px;
          border-bottom: 1px solid #2d2d3a;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .card-header h2 {
          margin: 0 0 4px 0;
          font-size: 20px;
          color: #e5e7eb;
        }
        .card-header p {
          margin: 0;
          font-size: 14px;
          color: #9ca3af;
        }
        
        .card-body {
          padding: 30px;
        }
        
        .warning-box {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid #ef4444;
          border-radius: 8px;
          padding: 16px 20px;
          margin-bottom: 24px;
        }
        .warning-box p {
          margin: 0;
          color: #fca5a5;
          font-size: 14px;
          line-height: 1.5;
        }
        .warning-box strong {
          color: #ef4444;
          display: block;
          margin-bottom: 8px;
        }
        
        .endpoints-title {
          font-size: 14px;
          font-weight: 500;
          margin: 0 0 16px 0;
          color: #9ca3af;
        }
        
        .endpoints-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 8px;
          max-height: 300px;
          overflow-y: auto;
          padding: 8px;
          background: #14151a;
          border-radius: 8px;
        }
        
        .endpoint-item {
          display: flex;
          gap: 8px;
          padding: 6px 10px;
          font-size: 12px;
          font-family: monospace;
          color: #9ca3af;
          border-bottom: 1px solid #2d2d3a;
        }
        .endpoint-item:last-child {
          border-bottom: none;
        }
        .endpoint-number {
          color: #3b82f6;
          font-weight: 600;
        }
        
        .empty-message {
          color: #ef4444;
          font-size: 13px;
          margin: 0;
          padding: 16px;
        }
        
        .card-footer {
          padding: 20px 30px 30px 30px;
          display: flex;
          justify-content: center;
          border-top: 1px solid #2d2d3a;
        }
        
        .btn-danger {
          background: #ef4444;
          color: white;
          border: none;
          padding: 12px 32px;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-danger:hover:not(:disabled) {
          background: #dc2626;
        }
        .btn-danger:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        .progress-section {
          background: #1e1e2a;
          border: 1px solid #2d2d3a;
          border-radius: 12px;
          padding: 24px;
        }
        .progress-section.completed {
          border-color: #10b981;
        }
        .progress-section.error {
          border-color: #ef4444;
        }
        
        .progress-header {
          margin-bottom: 20px;
        }
        
        .progress-info {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 12px;
        }
        
        .progress-label {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          color: #6b7280;
          letter-spacing: 0.5px;
        }
        
        .progress-state {
          margin-top: 4px;
        }
        
        .progress-state-text {
          font-size: 14px;
          font-weight: 500;
          color: #e5e7eb;
        }
        
        .progress-percentage {
          font-size: 18px;
          font-weight: 600;
          color: #e5e7eb;
        }
        
        .progress-bar {
          width: 100%;
          height: 8px;
          background: #2d2d3a;
          border-radius: 4px;
          overflow: hidden;
        }
        
        .progress-fill {
          height: 100%;
          background: #3b82f6;
          transition: width 0.3s ease;
        }
        .progress-section.completed .progress-fill {
          background: #10b981;
        }
        .progress-section.error .progress-fill {
          background: #ef4444;
        }
        
        .terminal-logs {
          background: #0d0e12;
          border-radius: 8px;
          padding: 16px;
          font-family: monospace;
          font-size: 12px;
          max-height: 300px;
          overflow-y: auto;
        }
        
        .log-line {
          display: flex;
          gap: 12px;
          margin-bottom: 8px;
          padding: 4px 0;
          border-bottom: 1px solid #1f2028;
        }
        .log-line:last-child {
          border-bottom: none;
        }
        
        .log-time {
          color: #6b7280;
          flex-shrink: 0;
        }
        
        .log-line.info {
          color: #3b82f6;
        }
        .log-line.success {
          color: #10b981;
        }
        .log-line.error {
          color: #ef4444;
        }
        
        }
      `}</style>
    </div>
  );
};

export default MaintenancePage;