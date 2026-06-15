import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { elementService, type ElementDetails } from '../../services/IElementService';
import { ticketService, type Ticket } from '../../services/TicketService';
import { documentService, type Document } from '../../services/DocumentService';

export default function ElementDetailPage() {
    const { itemtype, id } = useParams<{ itemtype: string; id: string }>();
    const navigate = useNavigate();

    const [element, setElement] = useState<ElementDetails | null>(null);
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [documents, setDocuments] = useState<Document[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showAllTickets, setShowAllTickets] = useState(false);
    const [selectedImage, setSelectedImage] = useState<Document | null>(null);

    const isImageFile = (filename: string): boolean => {
        const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp'];
        const ext = filename.toLowerCase().substring(filename.lastIndexOf('.'));
        return imageExtensions.includes(ext);
    };

    const getDocumentPreviewUrl = (doc: Document): string => {
        return `http://localhost/front/document.send.php?docid=${doc.id}`;
    };

    useEffect(() => {
        const loadElementDetails = async () => {
            if (!itemtype || !id) {
                setError("Paramètres invalides");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const elementId = parseInt(id, 10);

                const elementData = await elementService.getElementDetails(elementId, itemtype);
                setElement(elementData);

                const ticketsData = await ticketService.getTicketsByElementId(elementId, itemtype);
                setTickets(ticketsData);

                const docsData = await documentService.getDocumentsByItem(elementId, itemtype);
                setDocuments(docsData);

                const logsData = await elementService.getLogs(elementId, itemtype);
                setLogs(logsData);

            } catch (err) {
                console.error("Erreur lors du chargement:", err);
                setError("Impossible de charger les détails de l'élément.");
            } finally {
                setLoading(false);
            }
        };

        loadElementDetails();
    }, [itemtype, id]);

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

    const formatShortDate = (dateStr?: string | null): string => {
        if (!dateStr) return 'Non renseignée';
        try {
            return new Date(dateStr).toLocaleDateString('fr-FR');
        } catch {
            return 'Date invalide';
        }
    };

    const getStatusLabel = (status?: { id: number; name: string } | null): string => {
        if (!status) return 'Non défini';
        return status.name || `Statut ${status.id}`;
    };

    const getEntityName = (entity?: { id: number; name: string; completename?: string } | null): string => {
        if (!entity) return 'Non renseignée';
        return entity.completename || entity.name || `Entité ${entity.id}`;
    };

    const getManufacturerName = (manufacturer?: { id: number; name: string } | null): string => {
        if (!manufacturer) return 'Non renseigné';
        return manufacturer.name;
    };

    const getUserName = (user?: { id: number; name: string } | null): string => {
        if (!user) return 'Non assigné';
        return user.name;
    };

    const getLocationName = (location?: { id: number; name: string } | null): string => {
        if (!location) return 'Non renseignée';
        return location.name;
    };

    const getModelName = (model?: { id: number; name: string } | null): string => {
        if (!model) return 'Non renseigné';
        return model.name;
    };

    const getTicketStatusLabel = (status?: { id: number; name: string } | null): string => {
        if (!status) return 'Inconnu';
        return status.name || `Statut ${status.id}`;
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

    if (loading) {
        return (
            <div className="ed-loading">
                <div className="loader"></div>
                <p>Chargement des détails...</p>
            </div>
        );
    }

    if (error || !element) {
        return (
            <div className="ed-error">
                <p>{error || "Élément non trouvé"}</p>
                <button onClick={() => navigate('/elements')} className="ed-btn-back">
                    Retour à la liste
                </button>
            </div>
        );
    }

    const displayedTickets = showAllTickets ? tickets : tickets.slice(0, 5);
    const imageDocuments = documents.filter(doc => doc.filename && isImageFile(doc.filename));
    const otherDocuments = documents.filter(doc => !doc.filename || !isImageFile(doc.filename));

    return (
        <div className="ed-container">
            <div className="ed-header">
                <button onClick={() => navigate('/elements')} className="ed-btn-back">
                    ← Retour
                </button>
                <h1>{element.name}</h1>
                <span className="ed-badge-type">{element.itemtype}</span>
            </div>

            {selectedImage && (
                <div className="ed-modal" onClick={() => setSelectedImage(null)}>
                    <div className="ed-modal-content" onClick={(e) => e.stopPropagation()}>
                        <button className="ed-modal-close" onClick={() => setSelectedImage(null)}>✕</button>
                        <img
                            src={getDocumentPreviewUrl(selectedImage)}
                            alt={selectedImage.name || selectedImage.filename}
                            className="ed-modal-image"
                        />
                        <div className="ed-modal-info">
                            <p><strong>{selectedImage.name || selectedImage.filename}</strong></p>
                            <p>Ajouté le {formatDate(selectedImage.date_creation)}</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="ed-grid">
                <div className="ed-main">
                    <div className="ed-card">
                        <h2>Informations générales</h2>
                        <table className="ed-info-table">
                            <tbody>
                                <tr>
                                    <th>ID</th>
                                    <td>{element.id}</td>
                                    <th>Type</th>
                                    <td>{element.itemtype}</td>
                                </tr>
                                <tr>
                                    <th>Statut</th>
                                    <td>{getStatusLabel(element.status)}</td>
                                    <th>Entité</th>
                                    <td>{getEntityName(element.entity)}</td>
                                </tr>
                                <tr>
                                    <th>Fabricant</th>
                                    <td>{getManufacturerName(element.manufacturer)}</td>
                                    <th>Modèle</th>
                                    <td>{getModelName(element.model)}</td>
                                </tr>
                                <tr>
                                    <th>Utilisateur</th>
                                    <td>{getUserName(element.user)}</td>
                                    <th>Localisation</th>
                                    <td>{getLocationName(element.location)}</td>
                                </tr>
                                <tr>
                                    <th>Numéro de série</th>
                                    <td>{element.serial || 'Non renseigné'}</td>
                                    <th>Numéro d'inventaire</th>
                                    <td>{element.otherserial || 'Non renseigné'}</td>
                                </tr>
                                <tr>
                                    <th>Date de création</th>
                                    <td>{formatDate(element.date_creation)}</td>
                                    <th>Dernière modification</th>
                                    <td>{formatDate(element.date_mod)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {imageDocuments.length > 0 && (
                        <div className="ed-card">
                            <h2>Images ({imageDocuments.length})</h2>
                            <table className="ed-image-table">
                                <thead>
                                    <tr>
                                        <th>Aperçu</th>
                                        <th>Nom</th>
                                        <th>Date d'ajout</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {imageDocuments.map((doc) => (
                                        <tr key={doc.id}>
                                            <td className="ed-image-cell">
                                                <img
                                                    src={getDocumentPreviewUrl(doc)}
                                                    alt={doc.name || doc.filename}
                                                    className="ed-table-thumb"
                                                    onClick={() => setSelectedImage(doc)}
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                    }}
                                                />
                                            </td>
                                            <td>{doc.name || doc.filename}</td>
                                            <td>{formatShortDate(doc.date_creation)}</td>
                                            <td>
                                                <button
                                                    className="ed-btn-view"
                                                    onClick={() => setSelectedImage(doc)}
                                                >
                                                    Voir
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {otherDocuments.length > 0 && (
                        <div className="ed-card">
                            <h2>Autres documents ({otherDocuments.length})</h2>
                            <table className="ed-doc-table">
                                <thead>
                                    <tr>
                                        <th>Nom</th>
                                        <th>Date d'ajout</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {otherDocuments.map((doc) => (
                                        <tr key={doc.id}>
                                            <td>{doc.name || doc.filename}</td>
                                            <td>{formatShortDate(doc.date_creation)}</td>
                                            <td>
                                                <a
                                                    href={getDocumentPreviewUrl(doc)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="ed-download-link"
                                                >
                                                    Télécharger
                                                </a>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {documents.length === 0 && (
                        <div className="ed-card">
                            <h2>Documents joints</h2>
                            <p className="ed-empty-text">Aucun document associé.</p>
                        </div>
                    )}
                </div>

                <div className="ed-sidebar">
                    <div className="ed-card">
                        <h2>Tickets associés ({tickets.length})</h2>
                        {tickets.length === 0 ? (
                            <p className="ed-empty-text">Aucun ticket associé.</p>
                        ) : (
                            <>
                                <div className="ed-table-wrapper">
                                    <table className="ed-ticket-table">
                                        <thead>
                                            <tr>
                                                <th>ID</th>
                                                <th>Titre</th>
                                                <th>Statut</th>
                                                <th>Priorité</th>
                                                <th>Date</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {displayedTickets.map((ticket) => (
                                                <tr key={ticket.id}>
                                                    <td className="ed-ticket-id-cell">#{ticket.id}</td>
                                                    <td className="ed-ticket-title-cell">{ticket.name}</td>
                                                    <td>
                                                        <span className="ed-ticket-status-badge">{getTicketStatusLabel(ticket.status)}</span>
                                                    </td>
                                                    <td>
                                                        <span className={`ed-ticket-priority-badge priority-${ticket.priority || 3}`}>
                                                            {getPriorityLabel(ticket.priority)}
                                                        </span>
                                                    </td>
                                                    <td>{formatShortDate(ticket.date)}</td>
                                                    <td>
                                                        <button
                                                            className="ed-btn-ticket"
                                                            onClick={() => navigate(`/backoffice/tickets/${ticket.id}`)}
                                                        >
                                                            Détails
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {tickets.length > 5 && (
                                    <button
                                        className="ed-btn-show-more"
                                        onClick={() => setShowAllTickets(!showAllTickets)}
                                    >
                                        {showAllTickets ? 'Voir moins' : `Voir tous les tickets (${tickets.length})`}
                                    </button>
                                )}
                            </>
                        )}
                    </div>

                    <div className="ed-card">
                        <h2>Historique ({logs.length})</h2>
                        {logs.length === 0 ? (
                            <p className="ed-empty-text">Aucun historique disponible.</p>
                        ) : (
                            <div className="ed-table-wrapper" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                <table className="ed-ticket-table">
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Date</th>
                                            <th>Utilisateur</th>
                                            <th>Modification</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map((log) => (
                                            <tr key={log.id}>
                                                <td className="ed-ticket-id-cell">#{log.id}</td>
                                                <td>{formatShortDate(log.date_mod)}</td>
                                                <td>{log.user_name || (log.users_id ? `Utilisateur #${log.users_id}` : 'Système')}</td>
                                                <td>
                                                    <div style={{ fontSize: '13px' }}>
                                                        {/* Affichage enrichi des actions (ex: liaison d'un item) */}
                                                        {log.itemtype_link && log.itemtype_link !== '0' && (
                                                            <div style={{ color: '#3b82f6', marginBottom: '4px', fontWeight: 500 }}>
                                                                Lien avec : {log.itemtype_link}
                                                            </div>
                                                        )}
                                                        {log.old_value && <div style={{ color: '#ef4444' }}><del>{log.old_value}</del></div>}
                                                        {log.new_value && <div style={{ color: '#10b981' }}>{log.new_value}</div>}
                                                        {(!log.old_value && !log.new_value) && (
                                                            <span style={{ color: '#6b7280', fontStyle: 'italic' }}>
                                                                Action ID: {log.linked_action || log.id_search_option || 'N/A'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                .ed-container {
                    max-width: 1400px;
                    margin: 0 auto;
                    padding: 24px;
                    font-family: system-ui, sans-serif;
                }
                .ed-header {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-bottom: 24px;
                    flex-wrap: wrap;
                }
                .ed-header h1 {
                    margin: 0;
                    font-size: 24px;
                    color: #e5e7eb;
                }
                .ed-btn-back {
                    background: #2d2d3a;
                    border: 1px solid #3d3d4a;
                    padding: 8px 16px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-size: 14px;
                    color: #e5e7eb;
                }
                .ed-btn-back:hover {
                    background: #3d3d4a;
                }
                .ed-badge-type {
                    background: #1e293b;
                    color: #93c5fd;
                    padding: 4px 12px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }
                .ed-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 24px;
                }
                @media (max-width: 1000px) {
                    .ed-grid {
                        grid-template-columns: 1fr;
                    }
                }
                .ed-card {
                    background: #1e1e2a;
                    border: 1px solid #2d2d3a;
                    border-radius: 12px;
                    padding: 20px;
                    margin-bottom: 24px;
                }
                .ed-card h2 {
                    margin: 0 0 16px 0;
                    font-size: 16px;
                    font-weight: 600;
                    color: #e5e7eb;
                    border-bottom: 1px solid #2d2d3a;
                    padding-bottom: 8px;
                }
                .ed-empty-text {
                    color: #6b7280;
                    font-style: italic;
                    margin: 0;
                    text-align: center;
                    padding: 20px;
                }
                .ed-info-table {
                    width: 100%;
                    border-collapse: collapse;
                }
                .ed-info-table th {
                    width: 25%;
                    text-align: left;
                    padding: 8px 12px;
                    background: #14151a;
                    color: #9ca3af;
                    font-weight: 500;
                    font-size: 12px;
                }
                .ed-info-table td {
                    padding: 8px 12px;
                    color: #e5e7eb;
                    font-size: 14px;
                }
                .ed-image-table, .ed-doc-table, .ed-ticket-table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 13px;
                }
                .ed-image-table th, .ed-doc-table th, .ed-ticket-table th {
                    text-align: left;
                    padding: 10px 12px;
                    background: #14151a;
                    color: #9ca3af;
                    font-weight: 500;
                    font-size: 12px;
                    border-bottom: 1px solid #2d2d3a;
                }
                .ed-image-table td, .ed-doc-table td, .ed-ticket-table td {
                    padding: 10px 12px;
                    color: #cbd5e1;
                    border-bottom: 1px solid #2d2d3a;
                }
                .ed-image-table tr:last-child td, .ed-doc-table tr:last-child td, .ed-ticket-table tr:last-child td {
                    border-bottom: none;
                }
                .ed-table-thumb {
                    width: 50px;
                    height: 50px;
                    object-fit: cover;
                    border-radius: 6px;
                    cursor: pointer;
                }
                .ed-image-cell {
                    width: 70px;
                }
                .ed-btn-view {
                    background: #3b82f6;
                    border: none;
                    color: white;
                    padding: 4px 12px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 11px;
                }
                .ed-btn-view:hover {
                    background: #2563eb;
                }
                .ed-download-link {
                    color: #3b82f6;
                    text-decoration: none;
                    font-size: 12px;
                }
                .ed-download-link:hover {
                    text-decoration: underline;
                }
                .ed-table-wrapper {
                    overflow-x: auto;
                }
                .ed-ticket-id-cell {
                    font-weight: 600;
                    color: #3b82f6;
                }
                .ed-ticket-title-cell {
                    font-weight: 500;
                    color: #e5e7eb;
                }
                .ed-ticket-status-badge {
                    background: #2d2d3a;
                    padding: 2px 8px;
                    border-radius: 4px;
                    font-size: 11px;
                }
                .ed-ticket-priority-badge {
                    padding: 2px 8px;
                    border-radius: 4px;
                    font-size: 11px;
                }
                .priority-1, .priority-2 { background: #6b7280; color: white; }
                .priority-3 { background: #f59e0b; color: #1a1a1a; }
                .priority-4 { background: #f97316; color: white; }
                .priority-5, .priority-6 { background: #ef4444; color: white; }
                .ed-btn-ticket {
                    background: transparent;
                    border: 1px solid #3b82f6;
                    color: #3b82f6;
                    padding: 4px 12px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 11px;
                }
                .ed-btn-ticket:hover {
                    background: #3b82f6;
                    color: #fff;
                }
                .ed-btn-show-more {
                    background: none;
                    border: none;
                    color: #3b82f6;
                    cursor: pointer;
                    font-size: 13px;
                    margin-top: 16px;
                    padding: 8px;
                    width: 100%;
                    text-align: center;
                }
                .ed-btn-show-more:hover {
                    text-decoration: underline;
                }
                .ed-modal {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.9);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                }
                .ed-modal-content {
                    position: relative;
                    max-width: 90%;
                    max-height: 90%;
                    background: #1e1e2a;
                    border-radius: 12px;
                    padding: 16px;
                }
                .ed-modal-close {
                    position: absolute;
                    top: -40px;
                    right: 0;
                    background: none;
                    border: none;
                    color: white;
                    font-size: 28px;
                    cursor: pointer;
                }
                .ed-modal-image {
                    max-width: 100%;
                    max-height: 70vh;
                    object-fit: contain;
                }
                .ed-modal-info {
                    margin-top: 12px;
                    color: #e5e7eb;
                    font-size: 13px;
                }
                .ed-loading, .ed-error {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    min-height: 400px;
                    gap: 16px;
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
                @media (prefers-color-scheme: light) {
                    .ed-header h1 { color: #111827; }
                    .ed-btn-back { background: #f3f4f6; border-color: #d1d5db; color: #374151; }
                    .ed-btn-back:hover { background: #e5e7eb; }
                    .ed-badge-type { background: #e0e7ff; color: #3730a3; }
                    .ed-card { background: #fff; border-color: #e5e7eb; }
                    .ed-card h2 { color: #111827; border-bottom-color: #e5e7eb; }
                    .ed-info-table th { background: #f3f4f6; color: #6b7280; }
                    .ed-info-table td { color: #374151; }
                    .ed-image-table th, .ed-doc-table th, .ed-ticket-table th { background: #f3f4f6; color: #6b7280; border-bottom-color: #e5e7eb; }
                    .ed-image-table td, .ed-doc-table td, .ed-ticket-table td { color: #374151; border-bottom-color: #e5e7eb; }
                    .ed-ticket-title-cell { color: #111827; }
                    .ed-ticket-status-badge { background: #e5e7eb; }
                }
            `}</style>
        </div>
    );
}