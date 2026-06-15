/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { ticketService, type Ticket, type LinkedItem, type LinkedDocument, type TicketSolution } from '../../services/TicketService';

// Fonctions utilitaires pour les libellés
const getUrgencyLabel = (urgencyId?: number): string => {
    const urgencyMap: Record<number, string> = {
        1: 'Très faible',
        2: 'Faible',
        3: 'Moyenne',
        4: 'Forte',
        5: 'Très forte'
    };
    return urgencyId ? urgencyMap[urgencyId] || `Urgence ${urgencyId}` : 'Non définie';
};

const getImpactLabel = (impactId?: number): string => {
    const impactMap: Record<number, string> = {
        1: 'Très faible',
        2: 'Faible',
        3: 'Moyen',
        4: 'Fort',
        5: 'Très fort'
    };
    return impactId ? impactMap[impactId] || `Impact ${impactId}` : 'Non défini';
};

const getPriorityLabel = (priorityId?: number): string => {
    const priorityMap: Record<number, string> = {
        1: 'Très basse',
        2: 'Basse',
        3: 'Moyenne',
        4: 'Haute',
        5: 'Très haute',
        6: 'Critique'
    };
    return priorityId ? priorityMap[priorityId] || `Priorité ${priorityId}` : 'Non définie';
};

export default function TicketDetailPage() {
    const [ticket, setTicket] = useState<Ticket | null>(null);
    const [items, setItems] = useState<LinkedItem[]>([]);
    const [documents, setDocuments] = useState<LinkedDocument[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [relatedTickets, setRelatedTickets] = useState<Ticket[]>([]);
    const [showRelated, setShowRelated] = useState(false);
    const [solutions, setSolutions] = useState<TicketSolution[]>([]);

    const ticketIdStr = window.location.pathname.split('/').pop();
    const ticketId = ticketIdStr ? Number(ticketIdStr) : null;
    const isInvalidId = !ticketId || isNaN(ticketId);

    useEffect(() => {
        if (isInvalidId) {
            return;
        }

        const fetchAllDetails = async () => {
            setLoading(true);
            try {
                const [ticketData, itemsData, docsData, solutionsData] = await Promise.all([
                    ticketService.getTicketById(ticketId),
                    ticketService.getLinkedItems(ticketId),
                    ticketService.getLinkedDocuments(ticketId),
                    ticketService.getSolutions(ticketId)
                ]);

                setTicket(ticketData);
                setItems(itemsData);
                setDocuments(docsData);
                setSolutions(solutionsData);

                if (itemsData.length > 0) {
                    const firstItem = itemsData[0];
                    const related = await ticketService.getTicketsByElementId(firstItem.items_id, firstItem.itemtype);
                    const filteredRelated = related.filter(t => t.id !== ticketId);
                    setRelatedTickets(filteredRelated);
                }
            } catch (err) {
                console.error("[TicketDetailPage] Erreur lors du chargement :", err);
                setError("Impossible de charger les détails du ticket.");
            } finally {
                setLoading(false);
            }
        };

        fetchAllDetails();
    }, [ticketId, isInvalidId]);

    if (isInvalidId) {
        return <div className="td-error">ID du ticket invalide ou manquant.</div>;
    }

    if (loading) {
        return <div className="td-loading">Chargement des détails du ticket...</div>;
    }

    if (error || !ticket) {
        return <div className="td-error">{error || "Ticket introuvable."}</div>;
    }

    const totalCost = Array.isArray(ticket.costs)
        ? ticket.costs.reduce((sum, cost) => {
            const fixed = Number(cost.cost_fixed) || 0;
            const timeCost = Number(cost.cost_time) || 0;
            const durationHours = (Number(cost.duration) || 0) / 3600;
            return sum + fixed + (timeCost * durationHours);
        }, 0)
        : 0;

    const formatDate = (dateStr?: string | null): string => {
        if (!dateStr) return 'Non renseignée';
        try {
            return new Date(dateStr).toLocaleString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return 'Date invalide';
        }
    };

    const getTicketAge = (): number => {
        if (!ticket.date) return 0;
        const created = new Date(ticket.date);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - created.getTime());
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    const getResolutionTime = (): string => {
        if (!ticket.date_solve || !ticket.date) return 'Non résolu';
        const created = new Date(ticket.date);
        const resolved = new Date(ticket.date_solve);
        const diffHours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60);
        if (diffHours < 24) {
            return `${diffHours.toFixed(1)} heures`;
        }
        return `${(diffHours / 24).toFixed(1)} jours`;
    };

    return (
        <div className="td-container">
            <div className="td-header">
                <button className="td-back-btn" onClick={() => window.history.back()}>
                    ← Retour
                </button>
                <h1 className="td-title">Ticket #{ticket.id} : {ticket.name}</h1>
                <div className="td-badges-row">
                    <span className="td-badge-status">{ticket.status?.name || 'Nouveau'}</span>
                    <span className="td-badge-priority">Priorité : {getPriorityLabel(ticket.priority)}</span>
                </div>
            </div>

            <div className="td-grid">
                {/* Colonne de gauche */}
                <div className="td-main">
                    <div className="td-card">
                        <h2>Description</h2>
                        <div
                            className="td-content"
                            dangerouslySetInnerHTML={{ __html: ticket.content || '<i>Aucune description fournie.</i>' }}
                        />
                    </div>

                    <div className="td-card">
                        <h2>Solutions ({solutions.length})</h2>
                        {solutions.length === 0 ? (
                            <p className="td-empty-text">Aucune solution enregistrée pour ce ticket.</p>
                        ) : (
                            <ul className="td-list">
                                {solutions.map((sol) => {
                                    const statusMap: Record<number, { label: string; className: string }> = {
                                        1: { label: 'Aucun', className: 'td-sol-none' },
                                        2: { label: 'En attente', className: 'td-sol-waiting' },
                                        3: { label: 'Acceptée', className: 'td-sol-accepted' },
                                        4: { label: 'Refusée', className: 'td-sol-refused' }
                                    };
                                    const solStatus = statusMap[sol.status] || { label: `Statut ${sol.status}`, className: '' };
                                    return (
                                        <li key={sol.id} className="td-list-item td-sol-item">
                                            <div className="td-sol-header">
                                                <span className={`td-sol-badge ${solStatus.className}`}>{solStatus.label}</span>
                                                <span className="td-sol-date">{formatDate(sol.date_creation)}</span>
                                            </div>
                                            <div
                                                className="td-sol-content"
                                                dangerouslySetInnerHTML={{ __html: sol.content || '<i>Pas de contenu.</i>' }}
                                            />
                                            {sol.date_approval && (
                                                <div className="td-sol-approval">
                                                    Approuvée le {formatDate(sol.date_approval)}
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <div className="td-card">
                        <h2>Chronologie</h2>
                        <div className="td-info-grid">
                            <div className="td-info-item">
                                <span className="td-info-label">Date d'ouverture</span>
                                <span className="td-info-value">{formatDate(ticket.date)}</span>
                            </div>
                            <div className="td-info-item">
                                <span className="td-info-label">Âge du ticket</span>
                                <span className="td-info-value">{getTicketAge()} jour(s)</span>
                            </div>
                            {ticket.date_solve && (
                                <div className="td-info-item">
                                    <span className="td-info-label">Date de résolution</span>
                                    <span className="td-info-value">{formatDate(ticket.date_solve)}</span>
                                </div>
                            )}
                            {ticket.date_close && (
                                <div className="td-info-item">
                                    <span className="td-info-label">Date de clôture</span>
                                    <span className="td-info-value">{formatDate(ticket.date_close)}</span>
                                </div>
                            )}
                            {ticket.date_solve && (
                                <div className="td-info-item">
                                    <span className="td-info-label">Temps de résolution</span>
                                    <span className="td-info-value">{getResolutionTime()}</span>
                                </div>
                            )}
                            <div className="td-info-item">
                                <span className="td-info-label">Dernière modification</span>
                                <span className="td-info-value">{formatDate(ticket.date_mod)}</span>
                            </div>
                        </div>
                    </div>

                    <div className="td-card">
                        <h2>Criticité ITIL</h2>
                        <div className="td-info-grid td-three-col">
                            <div className="td-info-item">
                                <span className="td-info-label">Urgence</span>
                                <span className="td-info-value">{getUrgencyLabel(ticket.urgency)}</span>
                            </div>
                            <div className="td-info-item">
                                <span className="td-info-label">Impact</span>
                                <span className="td-info-value">{getImpactLabel(ticket.impact)}</span>
                            </div>
                            <div className="td-info-item">
                                <span className="td-info-label">Priorité calculée</span>
                                <span className="td-info-value">{getPriorityLabel(ticket.priority)}</span>
                            </div>
                        </div>
                        <div className="td-matrix-note">
                            La priorité est calculée à partir de l'urgence et de l'impact selon la matrice ITIL.
                        </div>
                    </div>

                    {(ticket.type || ticket.request_type || ticket.category) && (
                        <div className="td-card">
                            <h2>Classification</h2>
                            <div className="td-info-grid">
                                {ticket.type && (
                                    <div className="td-info-item">
                                        <span className="td-info-label">Type</span>
                                        <span className="td-info-value">{ticket.type === 1 ? 'Incident' : ticket.type === 2 ? 'Demande' : ticket.type}</span>
                                    </div>
                                )}
                                {ticket.request_type && (
                                    <div className="td-info-item">
                                        <span className="td-info-label">Type de requête</span>
                                        <span className="td-info-value">{ticket.request_type.name}</span>
                                    </div>
                                )}
                                {ticket.category && (
                                    <div className="td-info-item">
                                        <span className="td-info-label">Catégorie</span>
                                        <span className="td-info-value">{(ticket.category as any)?.name || 'Non catégorisé'}</span>
                                    </div>
                                )}
                                {ticket.entity && (
                                    <div className="td-info-item">
                                        <span className="td-info-label">Entité</span>
                                        <span className="td-info-value">{ticket.entity.completename || ticket.entity.name}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="td-card">
                        <h2>Historique des modifications</h2>
                        {ticket.logs && ticket.logs.length > 0 ? (
                            <ul className="td-list">
                                {ticket.logs.slice(0, 20).map((log) => (
                                    <li key={log.id} className="td-list-item td-log-item">
                                        <div className="td-log-meta">{new Date(log.date_mod).toLocaleString()}</div>
                                        <div className="td-log-text">
                                            <strong>Champ #{log.id_search_option}</strong> :{' '}
                                            {log.old_value && <span className="td-log-old">« {log.old_value} »</span>}
                                            <span> → </span>
                                            <span className="td-log-new">« {log.new_value || 'vide'} »</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="td-empty-text">Aucune modification enregistrée dans l'historique.</p>
                        )}
                    </div>
                </div>

                {/* Colonne de droite */}
                <div className="td-sidebar">
                    <div className="td-card">
                        <h2>Acteurs</h2>
                        <div className="td-info-item">
                            <span className="td-info-label">Créé par</span>
                            <span className="td-info-value">{ticket.user_editor?.name || 'Système'}</span>
                        </div>
                        <div className="td-info-item">
                            <span className="td-info-label">Demandeur</span>
                            <span className="td-info-value">{ticket.user_recipient?.name || 'Aucun'}</span>
                        </div>
                        {ticket.team && ticket.team.length > 0 && (
                            <div className="td-info-item">
                                <span className="td-info-label">Équipe assignée</span>
                                <span className="td-info-value">{ticket.team.map((t: any) => t.name).join(', ')}</span>
                            </div>
                        )}
                    </div>

                    <div className="td-card">
                        <h2>Suivi Financier</h2>
                        <div className="td-total-cost">
                            <span className="td-cost-label">Coût total estimé</span>
                            <span className="td-cost-value">{totalCost.toFixed(2)} €</span>
                        </div>
                        <div className="td-total-cost">
                            <span className="td-cost-label">Coût total SQlite</span>
                            <span className="td-cost-value">{ticket.totalCostSqlite} €</span>
                        </div>
                        {ticket.costs && ticket.costs.length > 0 ? (
                            <div className="td-cost-details">
                                <strong className="td-sub-title">Détail des lignes :</strong>
                                <ul className="td-mini-list">
                                    {ticket.costs.map((c, idx) => {
                                        const fixed = Number(c.cost_fixed) || 0;
                                        const timeCost = Number(c.cost_time) || 0;
                                        const duration = (Number(c.duration) || 0) / 3600;
                                        const lineCost = fixed + (timeCost * duration);
                                        return (
                                            <li key={c.id || idx}>
                                                <span>{c.name || `Ligne #${idx + 1}`}</span>
                                                <strong>{lineCost.toFixed(2)} €</strong>
                                                {duration > 0 && <span className="td-duration">({duration.toFixed(1)}h)</span>}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ) : (
                            <p className="td-empty-text">Aucun coût enregistré.</p>
                        )}
                    </div>

                    <div className="td-card">
                        <h2>Matériels liés</h2>
                        {items.length === 0 ? (
                            <p className="td-empty-text">Aucun matériel associé.</p>
                        ) : (
                            <>
                                <ul className="td-list">
                                    {items.map((item) => (
                                        <li key={item.id} className="td-list-item">
                                            <span className="td-badge">{item.itemtype}</span>
                                            <span>ID: {item.items_id}</span>
                                        </li>
                                    ))}
                                </ul>
                                {relatedTickets.length > 0 && (
                                    <div className="td-related">
                                        <button
                                            className="td-related-toggle"
                                            onClick={() => setShowRelated(!showRelated)}
                                        >
                                            {showRelated ? 'Masquer' : 'Voir'} les autres tickets ({relatedTickets.length})
                                        </button>
                                        {showRelated && (
                                            <ul className="td-related-list">
                                                {relatedTickets.slice(0, 5).map(t => (
                                                    <li key={t.id}>
                                                        <a href={`/tickets/${t.id}`}>
                                                            #{t.id} - {t.name}
                                                        </a>
                                                        <span className="td-related-status">{t.status?.name}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    <div className="td-card">
                        <h2>Documents joints</h2>
                        {documents.length === 0 ? (
                            <p className="td-empty-text">Aucun document joint.</p>
                        ) : (
                            <ul className="td-list">
                                {documents.map((doc) => (
                                    <li key={doc.id} className="td-list-item">
                                        <span>{doc.alternative_filename || `Document #${doc.documents_id}`}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {ticket.time_to_resolve && (
                        <div className="td-card">
                            <h2>Engagements SLA</h2>
                            <div className="td-info-item">
                                <span className="td-info-label">Délai de résolution TTR</span>
                                <span className="td-info-value">{formatDate(ticket.time_to_resolve)}</span>
                            </div>
                            {ticket.internal_resolution_date && (
                                <div className="td-info-item">
                                    <span className="td-info-label">Résolution interne</span>
                                    <span className="td-info-value">{formatDate(ticket.internal_resolution_date)}</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                .td-container {
                    max-width: 1400px;
                    margin: 0 auto;
                    padding: 24px;
                    font-family: system-ui, -apple-system, sans-serif;
                    color: #1a1a1a;
                    background: #ffffff;
                }
                .td-header {
                    margin-bottom: 24px;
                }
                .td-back-btn {
                    background: #f5f5f5;
                    border: 1px solid #e0e0e0;
                    padding: 6px 12px;
                    border-radius: 4px;
                    cursor: pointer;
                    margin-bottom: 12px;
                    font-size: 14px;
                    color: #1a1a1a;
                }
                .td-back-btn:hover {
                    background: #ebebeb;
                }
                .td-title {
                    margin: 0 0 12px 0;
                    font-size: 26px;
                    font-weight: 600;
                    color: #1a1a1a;
                }
                .td-badges-row {
                    display: flex;
                    gap: 12px;
                    flex-wrap: wrap;
                }
                .td-badge-status, .td-badge-priority {
                    padding: 4px 12px;
                    border-radius: 4px;
                    font-size: 12px;
                    font-weight: 500;
                    background: #f0f0f0;
                    color: #1a1a1a;
                    border: 1px solid #e0e0e0;
                }
                .td-grid {
                    display: grid;
                    grid-template-columns: 2fr 1fr;
                    gap: 24px;
                }
                .td-card {
                    background: #ffffff;
                    border: 1px solid #e0e0e0;
                    border-radius: 8px;
                    padding: 20px;
                    margin-bottom: 24px;
                }
                .td-card h2 {
                    margin-top: 0;
                    margin-bottom: 16px;
                    font-size: 14px;
                    font-weight: 600;
                    border-bottom: 1px solid #e0e0e0;
                    padding-bottom: 8px;
                    color: #1a1a1a;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .td-content {
                    background: #fafafa;
                    padding: 16px;
                    border-radius: 4px;
                    border-left: 2px solid #999;
                    line-height: 1.6;
                    font-size: 14px;
                }
                .td-info-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 12px;
                }
                .td-three-col {
                    grid-template-columns: repeat(3, 1fr);
                }
                .td-info-item {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }
                .td-info-label {
                    font-size: 11px;
                    font-weight: 600;
                    text-transform: uppercase;
                    color: #666;
                    letter-spacing: 0.5px;
                }
                .td-info-value {
                    font-size: 14px;
                    font-weight: 500;
                    color: #1a1a1a;
                }
                .td-matrix-note {
                    margin-top: 12px;
                    font-size: 11px;
                    color: #999;
                    text-align: center;
                }
                .td-total-cost {
                    background: #fafafa;
                    border: 1px solid #e0e0e0;
                    border-radius: 8px;
                    padding: 12px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 12px;
                }
                .td-cost-label {
                    font-size: 12px;
                    font-weight: 600;
                    color: #1a1a1a;
                    text-transform: uppercase;
                }
                .td-cost-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1a1a1a;
                }
                .td-cost-details {
                    margin-top: 12px;
                    border-top: 1px solid #e0e0e0;
                    padding-top: 8px;
                }
                .td-sub-title {
                    font-size: 11px;
                    display: block;
                    margin-bottom: 6px;
                    color: #666;
                }
                .td-mini-list {
                    list-style: none;
                    padding: 0;
                    margin: 0;
                    font-size: 12px;
                }
                .td-mini-list li {
                    display: flex;
                    justify-content: space-between;
                    padding: 6px 0;
                    border-bottom: 1px solid #f0f0f0;
                }
                .td-duration {
                    font-size: 10px;
                    color: #999;
                    margin-left: 6px;
                }
                .td-list {
                    list-style: none;
                    padding: 0;
                    margin: 0;
                }
                .td-list-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px 0;
                    border-bottom: 1px solid #f0f0f0;
                    font-size: 13px;
                }
                .td-list-item:last-child {
                    border-bottom: none;
                }
                .td-badge {
                    background: #f0f0f0;
                    color: #1a1a1a;
                    padding: 2px 8px;
                    border-radius: 4px;
                    font-size: 11px;
                    font-weight: 500;
                }
                .td-empty-text {
                    font-size: 13px;
                    font-style: italic;
                    color: #999;
                    margin: 0;
                }
                .td-log-item {
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 4px;
                }
                .td-log-meta {
                    font-size: 11px;
                    font-weight: 500;
                    color: #666;
                }
                .td-log-text {
                    font-size: 13px;
                }
                .td-log-old {
                    text-decoration: line-through;
                    color: #999;
                    margin-right: 4px;
                }
                .td-log-new {
                    font-weight: 600;
                    color: #1a1a1a;
                }
                .td-related {
                    margin-top: 16px;
                }
                .td-related-toggle {
                    background: none;
                    border: none;
                    color: #1a1a1a;
                    cursor: pointer;
                    font-size: 12px;
                    padding: 0;
                    margin-bottom: 8px;
                    text-decoration: underline;
                }
                .td-related-list {
                    list-style: none;
                    padding: 0;
                    margin: 0;
                }
                .td-related-list li {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 6px 0;
                    font-size: 12px;
                }
                .td-related-list a {
                    color: #1a1a1a;
                    text-decoration: none;
                }
                .td-related-list a:hover {
                    text-decoration: underline;
                }
                .td-related-status {
                    font-size: 10px;
                    background: #f0f0f0;
                    padding: 2px 6px;
                    border-radius: 4px;
                }
                .td-loading, .td-error {
                    padding: 60px;
                    text-align: center;
                    font-size: 16px;
                    font-weight: 500;
                }
                .td-error {
                    color: #cc0000;
                }
                @media (max-width: 850px) {
                    .td-grid {
                        grid-template-columns: 1fr;
                    }
                    .td-info-grid {
                        grid-template-columns: 1fr;
                    }
                }
                @media (prefers-color-scheme: dark) {
                    .td-container {
                        color: #e0e0e0;
                        background: #121212;
                    }
                    .td-back-btn {
                        background: #2a2a2a;
                        border-color: #3a3a3a;
                        color: #e0e0e0;
                    }
                    .td-back-btn:hover {
                        background: #353535;
                    }
                    .td-title {
                        color: #e0e0e0;
                    }
                    .td-badge-status, .td-badge-priority {
                        background: #2a2a2a;
                        border-color: #3a3a3a;
                        color: #e0e0e0;
                    }
                    .td-card {
                        background: #1e1e1e;
                        border-color: #3a3a3a;
                    }
                    .td-card h2 {
                        border-bottom-color: #3a3a3a;
                        color: #e0e0e0;
                    }
                    .td-content {
                        background: #252525;
                        border-left-color: #666;
                    }
                    .td-info-label {
                        color: #999;
                    }
                    .td-info-value {
                        color: #e0e0e0;
                    }
                    .td-matrix-note {
                        color: #777;
                    }
                    .td-total-cost {
                        background: #252525;
                        border-color: #3a3a3a;
                    }
                    .td-cost-label {
                        color: #e0e0e0;
                    }
                    .td-cost-value {
                        color: #e0e0e0;
                    }
                    .td-cost-details {
                        border-top-color: #3a3a3a;
                    }
                    .td-sub-title {
                        color: #999;
                    }
                    .td-mini-list li {
                        border-bottom-color: #3a3a3a;
                    }
                    .td-list-item {
                        border-bottom-color: #3a3a3a;
                    }
                    .td-badge {
                        background: #2a2a2a;
                        color: #e0e0e0;
                    }
                    .td-empty-text {
                        color: #777;
                    }
                    .td-log-meta {
                        color: #999;
                    }
                    .td-log-old {
                        color: #777;
                    }
                    .td-log-new {
                        color: #e0e0e0;
                    }
                    .td-related-toggle {
                        color: #e0e0e0;
                    }
                    .td-related-list a {
                        color: #e0e0e0;
                    }
                    .td-related-status {
                        background: #2a2a2a;
                    }
                }

            /* Solutions */
            .td-sol-item {
                flex-direction: column;
                align-items: stretch;
                gap: 8px;
            }
            .td-sol-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .td-sol-badge {
                padding: 2px 10px;
                border-radius: 4px;
                font-size: 11px;
                font-weight: 600;
                text-transform: uppercase;
            }
            .td-sol-none {
                background: #f0f0f0;
                color: #666;
            }
            .td-sol-waiting {
                background: #fff3cd;
                color: #856404;
            }
            .td-sol-accepted {
                background: #d4edda;
                color: #155724;
            }
            .td-sol-refused {
                background: #f8d7da;
                color: #721c24;
            }
            .td-sol-date {
                font-size: 11px;
                color: #999;
            }
            .td-sol-content {
                background: #fafafa;
                padding: 12px;
                border-radius: 4px;
                border-left: 3px solid #4caf50;
                font-size: 13px;
                line-height: 1.5;
            }
            .td-sol-approval {
                font-size: 11px;
                color: #666;
                font-style: italic;
            }

            @media (prefers-color-scheme: dark) {
                .td-sol-none {
                    background: #2a2a2a;
                    color: #999;
                }
                .td-sol-waiting {
                    background: #3d3200;
                    color: #ffc107;
                }
                .td-sol-accepted {
                    background: #1b3a1f;
                    color: #66bb6a;
                }
                .td-sol-refused {
                    background: #3a1b1f;
                    color: #ef5350;
                }
                .td-sol-content {
                    background: #252525;
                    border-left-color: #66bb6a;
                }
                .td-sol-approval {
                    color: #999;
                }
            }
            `}</style>
        </div>
    );
}