import { useState, useEffect } from 'react';
import { dashboardService, type DashboardStats } from '../../services/DashboardService';
import '../../assets/css/backoffice-global.css';
import '../../assets/css/dashboard-redesign.css';


export default function DashboardPage() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [volumeByType, setVolumeByType] = useState<Record<string, number>>({});

    const [inputStartDate, setInputStartDate] = useState<string>('');
    const [inputEndDate, setInputEndDate] = useState<string>('');

    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setIsLoading(true);
                const data = await dashboardService.getDashboardData(startDate, endDate);
                setStats(data);

                if (data.helpdesk) {
                    setVolumeByType(data.helpdesk.volumeByType || {});
                }

                setError(null);
            } catch (err) {
                console.error("Erreur de chargement du dashboard :", err);
                setError("Impossible de charger les statistiques.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchDashboardData();
    }, [startDate, endDate]);

    const handleApplyFilters = () => {
        setStartDate(inputStartDate);
        setEndDate(inputEndDate);
    };

    const handleResetFilters = () => {
        setInputStartDate('');
        setInputEndDate('');
        setStartDate('');
        setEndDate('');
    };

    const getAllOffenders = () => {
        if (!stats?.inventory?.allOffenders) return [];
        return stats.inventory.allOffenders;
    };

    if (isLoading && !stats) {
        return (
            <div className="backoffice-theme animate-fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="dashboard-redesign bo-content animate-fade-in">
            <header className="db-header">
                {/* <div className="db-title">
                  <h1>Analytics IT</h1>
                  <p>Vision globale de votre infrastructure et support</p>
                </div> */}

                <div className="db-filters glass-effect">
                    <div className="db-input-group">
                      <label>Début</label>
                      <input type="date" value={inputStartDate} onChange={(e) => setInputStartDate(e.target.value)} />
                    </div>
                    <div className="db-input-group">
                      <label>Fin</label>
                      <input type="date" value={inputEndDate} onChange={(e) => setInputEndDate(e.target.value)} />
                    </div>
                    <button onClick={handleApplyFilters} className="db-btn-primary">
                        Filtrer
                    </button>
                    {(startDate || endDate) && (
                      <button onClick={handleResetFilters} style={{ background: 'transparent', border: 'none', color: 'var(--bo-accent-red)', cursor: 'pointer', fontWeight: 700, padding: '0 12px' }}>Reset</button>
                    )}
                </div>
            </header>

            {error && <div className="glass-effect" style={{ padding: '20px', borderRadius: '16px', color: 'var(--bo-accent-red)', marginBottom: '32px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>{error}</div>}

            {stats && (
                <>
                    <div className="db-metrics-grid">
                        <div className="db-metric-card grad-blue-teal">
                            <span className="m-label">Items</span>
                            <span className="m-value">{Object.values(stats.inventory?.typeDistribution || {}).reduce((a, b) => a + b, 0)}</span>
                            <span className="m-subtext">Total des éléments actifs</span>
                        </div>

                        <div className="db-metric-card grad-indigo-pink">
                            <span className="m-label">Tickets</span>
                            <span className="m-value">
                              {(stats.helpdesk?.volumeByStatus?.['En cours'] || 0) + 
                               (stats.helpdesk?.volumeByStatus?.['Nouveau'] || 0) + 
                               (stats.helpdesk?.volumeByStatus?.['Clos'] || 0)}
                            </span>
                            <span className="m-subtext">Total des dossiers d'assistance</span>
                        </div>

                        <div className="db-metric-card grad-orange-red">
                            <span className="m-label">Budget Maintenance</span>
                            <span className="m-value">{(stats.helpdesk?.totalCost || 0).toLocaleString()} €</span>
                            <span className="m-subtext">Optimisation des coûts opérationnels</span>
                        </div>
                    </div>

                    <div className="db-grid">
                        <section className="db-card glass-effect">
                            <div className="db-card-header">
                                <div className="db-card-icon grad-indigo-pink">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                                  </svg>
                                </div>
                                <div className="db-card-title">
                                  <h3>Répartition du Parc</h3>
                                </div>
                            </div>
                            <div className="db-inv-grid">
                                {Object.entries(stats.inventory?.typeDistribution || {}).map(([type, count]) => (
                                    <div key={type} className="db-inv-item">
                                        <span className="db-inv-label">{type}</span>
                                        <span className="db-inv-value">{count}</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="db-card glass-effect">
                          <div className="db-card-header">
                              <div className="db-card-icon grad-blue-teal">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                </svg>
                              </div>
                              <div className="db-card-title">
                                <h3>État du Support</h3>
                              </div>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
                              {['Nouveau', 'En cours', 'Clos'].map((status) => (
                                  <div key={status} style={{ flex: '1', minWidth: '100px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--bo-glass-border)' }}>
                                      <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--bo-text-muted)', textTransform: 'uppercase' }}>{status}</span>
                                      <span style={{ fontSize: '20px', fontWeight: 900, color: status === 'En cours' ? 'var(--bo-accent-primary)' : 'inherit' }}>
                                        {stats.helpdesk?.volumeByStatus?.[status] || 0}
                                      </span>
                                  </div>
                              ))}
                          </div>
                          <div style={{ borderTop: '1px solid var(--bo-glass-border)', paddingTop: '20px' }}>
                              <h4 style={{ fontSize: '12px', fontWeight: 800, color: 'var(--bo-text-muted)', textTransform: 'uppercase', marginBottom: '12px' }}>Types de Demandes</h4>
                              <div style={{ display: 'flex', gap: '16px' }}>
                                  <div style={{ flex: 1, padding: '12px', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--bo-accent-red)' }}>Incidents</span>
                                      <div style={{ fontSize: '18px', fontWeight: 900 }}>{volumeByType['Incident'] || 0}</div>
                                  </div>
                                  <div style={{ flex: 1, padding: '12px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.1)' }}>
                                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--bo-accent-primary)' }}>Services</span>
                                      <div style={{ fontSize: '18px', fontWeight: 900 }}>{volumeByType['Demande de service'] || 0}</div>
                                  </div>
                              </div>
                          </div>
                        </section>
                    </div>

                    <section className="db-card glass-effect" style={{ marginTop: '32px' }}>
                        <div className="db-card-header">
                            <div className="db-card-icon grad-orange-red">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                </svg>
                            </div>
                            <div className="db-card-title">
                              <h3>Analyse des Poursuites et Coûts</h3>
                            </div>
                        </div>
                        <OffendersTable offenders={getAllOffenders()} />
                    </section>
                </>
            )}
        </div>
    );
}

function OffendersTable({ offenders }: { offenders: Array<{ name: string; type: string; count: number; totalCost: number, coutsup?: number, coutreouverture?: number }> }) {
    if (!offenders || offenders.length === 0) {
        return <p style={{ textAlign: 'center', padding: '40px', color: 'var(--bo-text-muted)' }}>Aucune donnée à afficher.</p>;
    }

    const totalCost = offenders.reduce((sum, o) => sum + o.totalCost, 0);
    const totalCostSqlite = offenders.reduce((sum, o) => sum + (o.coutsup || 0), 0);
    const totalCostReouverture = offenders.reduce((sum, o) => sum + (o.coutreouverture || 0), 0);

    return (
        <div className="db-table-container">
            <table className="db-table">
                <thead>
                    <tr>
                        <th>Type d'Équipement</th>
                        <th style={{ textAlign: 'right' }}>Coût GLPI</th>
                        <th style={{ textAlign: 'right' }}>Coût SQLite</th>
                        <th style={{ textAlign: 'right' }}>Réouverture</th>
                        <th style={{ textAlign: 'right' }}>Coût Total</th>
                    </tr>
                </thead>
                <tbody>
                    {offenders.map((offender, idx) => (
                        <tr key={idx}>
                            <td><span className="type-badge">{offender.type}</span></td>
                            <td style={{ textAlign: 'right' }}>{offender.totalCost.toLocaleString()} €</td>
                            <td style={{ textAlign: 'right' }}>{(offender.coutsup || 0).toLocaleString()} €</td>
                            <td style={{ textAlign: 'right' }}>{(offender.coutreouverture || 0).toLocaleString()} €</td>
                            <td style={{ textAlign: 'right' }}>
                              <strong style={{ color: 'var(--bo-accent-primary)' }}>
                                {(offender.totalCost + (offender.coutsup || 0) + (offender.coutreouverture || 0)).toLocaleString()} €
                              </strong>
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot style={{ background: 'rgba(255,255,255,0.05)', fontWeight: 800 }}>
                    <tr>
                        <td style={{ padding: '24px' }}>TOTAL GLOBAL</td>
                        <td style={{ textAlign: 'right' }}>{totalCost.toLocaleString()} €</td>
                        <td style={{ textAlign: 'right' }}>{totalCostSqlite.toLocaleString()} €</td>
                        <td style={{ textAlign: 'right' }}>{totalCostReouverture.toLocaleString()} €</td>
                        <td style={{ textAlign: 'right', color: 'var(--bo-accent-primary)', fontSize: '18px' }}>
                          {(totalCostSqlite + totalCost + totalCostReouverture).toLocaleString()} €
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
    );
}
