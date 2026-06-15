import React, { useState, useEffect } from 'react';
import { ticketService } from '../../services/TicketService';
import { ticketCostService, type TicketCost } from '../../services/TicketCostService';
import { userService, type User } from '../../services/UserService';
import { groupService, type Group } from '../../services/GroupService';
import { entityService, type Entity } from '../../services/EntityService';
import { locationService, type Location } from '../../services/LocationService';
import { itilCategoryService, type ITILCategory } from '../../services/ITILCategoryService';
import { slaService, type SLA } from '../../services/SLAService';
import { olaService, type OLA } from '../../services/OLAService';
import { elementService, type Element } from '../../services/IElementService';

// Local list dropdown definitions
const ticketTypes = [
    { id: 1, name: "Incident" },
    { id: 2, name: "Demande" }
];

const urgencies = [
    { id: 1, name: "Très basse" },
    { id: 2, name: "Basse" },
    { id: 3, name: "Moyenne" },
    { id: 4, name: "Haute" },
    { id: 5, name: "Très haute" }
];

const impacts = [
    { id: 1, name: "Très bas" },
    { id: 2, name: "Bas" },
    { id: 3, name: "Moyen" },
    { id: 4, name: "Haut" },
    { id: 5, name: "Très haut" }
];

const priorities = [
    { id: 1, name: "Très basse" },
    { id: 2, name: "Basse" },
    { id: 3, name: "Moyenne" },
    { id: 4, name: "Haute" },
    { id: 5, name: "Très haute" },
    { id: 6, name: "Majeure" }
];

const statuses = [
    { id: 1, name: "Nouveau" },
    { id: 2, name: "En cours (attribué)" },
    { id: 3, name: "En cours (planifié)" },
    { id: 4, name: "En attente" },
    { id: 5, name: "Résolu" },
    { id: 6, name: "Clos" }
];

const sources = [
    { id: 1, name: "Helpdesk" },
    { id: 2, name: "E-mail" },
    { id: 3, name: "Téléphone" },
    { id: 4, name: "Direct" },
    { id: 5, name: "Écrit" },
    { id: 6, name: "Fax" }
];

// Interface pour une ligne de coût
interface CostLine {
    id?: number;
    name: string;
    cost_fixed: number;
    cost_time: number;
    duration: number;
}

// Fonction pour initialiser l'input à la date et heure courantes au format requis
const getCurrentDateTimeLocal = (): string => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
};

// Fonction pour formater la durée (secondes -> HH:MM:SS)
const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// Fonction pour parser une durée (HH:MM:SS -> secondes)
const parseDuration = (durationStr: string): number => {
    const parts = durationStr.split(':');
    if (parts.length === 3) {
        const hours = parseInt(parts[0]) || 0;
        const minutes = parseInt(parts[1]) || 0;
        const seconds = parseInt(parts[2]) || 0;
        return hours * 3600 + minutes * 60 + seconds;
    }
    return 0;
};

export default function TicketFormulaire() {
    const [formData, setFormData] = useState({
        name: '',
        content: '',
        type: 1,
        category: '',
        urgency: 3,
        impact: 3,
        priority: 3,
        status: 1,
        source: 1,
        openingDate: getCurrentDateTimeLocal(),
        dueDate: '',
        sla: '',
        ola: '',
        requester: '',
        observer: '',
        assigneeUser: '',
        assigneeGroup: '',
        entity: '',
        location: '',
        actiontime: 0, // Durée totale en secondes
    });

    // Lignes de coût
    const [costLines, setCostLines] = useState<CostLine[]>([
        { name: '', cost_fixed: 0, cost_time: 0, duration: 0 }
    ]);

    // Équipements liés
    const [linkedAssets, setLinkedAssets] = useState<{ itemtype: string; items_id: string }[]>([
        { itemtype: '', items_id: '' }
    ]);

    // GLPI API Data
    const [users, setUsers] = useState<User[]>([]);
    const [groups, setGroups] = useState<Group[]>([]);
    const [entities, setEntities] = useState<Entity[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [categories, setCategories] = useState<ITILCategory[]>([]);
    const [slas, setSlas] = useState<SLA[]>([]);
    const [olas, setOlas] = useState<OLA[]>([]);

    // Assets
    const [assets, setAssets] = useState<Element[]>([]);
    const [assetTypes, setAssetTypes] = useState<string[]>([]);

    // UI States
    const [loadingData, setLoadingData] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [createdTicketId, setCreatedTicketId] = useState<number | null>(null);
    const [hasManuallySetPriority, setHasManuallySetPriority] = useState(false);

    useEffect(() => {
        const loadAllData = async () => {
            setLoadingData(true);
            setLoadError(null);
            try {
                const [
                    usersData, groupsData, entitiesData, locationsData,
                    categoriesData, slasData, olasData,
                    assetsData
                ] = await Promise.all([
                    userService.getAll().catch(() => []),
                    groupService.getAll().catch(() => []),
                    entityService.getAll().catch(() => []),
                    locationService.getAll().catch(() => []),
                    itilCategoryService.getAll().catch(() => []),
                    slaService.getAll().catch(() => []),
                    olaService.getAll().catch(() => []),
                    elementService.getAll().catch(() => []),
                ]);

                setUsers(usersData);
                setGroups(groupsData);
                setEntities(entitiesData);
                setLocations(locationsData);
                setCategories(categoriesData);
                setSlas(slasData);
                setOlas(olasData);
                setAssets(assetsData);
                const types = Array.from(new Set(assetsData.map(a => a.itemtype).filter(Boolean)));
                setAssetTypes(types as string[]);
            } catch (err) {
                console.error("Error loading GLPI data sources:", err);
                setLoadError("Certaines données n'ont pas pu être récupérées depuis GLPI.");
            } finally {
                setLoadingData(false);
            }
        };

        loadAllData();
    }, []);

    // Calcul du coût total
    const calculateTotalCost = (): number => {
        return costLines.reduce((total, line) => {
            const hourlyCost = (line.duration / 3600) * line.cost_time;
            return total + hourlyCost + line.cost_fixed;
        }, 0);
    };

    // Calcul de la durée totale
    const calculateTotalDuration = (): number => {
        return costLines.reduce((total, line) => total + line.duration, 0);
    };

    // Mettre à jour la durée totale du ticket
    const updateTotalDuration = (newDuration: number) => {
        setFormData(prev => ({ ...prev, actiontime: newDuration }));
    };

    // Gestion des lignes de coût
    const handleCostLineChange = (index: number, field: keyof CostLine, value: string | number) => {
        const newLines = [...costLines];
        newLines[index] = { ...newLines[index], [field]: value };

        // Si c'est la durée qui change, mettre à jour la durée totale
        if (field === 'duration') {
            const totalDuration = newLines.reduce((sum, line) => sum + (typeof line.duration === 'number' ? line.duration : 0), 0);
            updateTotalDuration(totalDuration);
        }

        setCostLines(newLines);
    };

    const addCostLine = () => {
        setCostLines([...costLines, { name: '', cost_fixed: 0, cost_time: 0, duration: 0 }]);
    };

    const removeCostLine = (index: number) => {
        const newLines = costLines.filter((_, i) => i !== index);
        setCostLines(newLines);
        // Recalculer la durée totale
        const totalDuration = newLines.reduce((sum, line) => sum + line.duration, 0);
        updateTotalDuration(totalDuration);
    };

    const getFilteredAssetsForType = (itemtype: string) => {
        if (!itemtype) return [];
        return assets.filter(a => a.itemtype === itemtype);
    };

    const handleLinkedAssetChange = (index: number, field: 'itemtype' | 'items_id', value: string) => {
        const newAssets = [...linkedAssets];
        newAssets[index] = { ...newAssets[index], [field]: value };
        if (field === 'itemtype') {
            newAssets[index].items_id = '';
        }
        setLinkedAssets(newAssets);
    };

    const addLinkedAsset = () => {
        setLinkedAssets([...linkedAssets, { itemtype: '', items_id: '' }]);
    };

    const removeLinkedAsset = (index: number) => {
        setLinkedAssets(linkedAssets.filter((_, i) => i !== index));
    };

    const calculatePriority = (urgency: number, impact: number): number => {
        const matrix: Record<number, Record<number, number>> = {
            1: { 1: 1, 2: 2, 3: 2, 4: 3, 5: 3 },
            2: { 1: 2, 2: 2, 3: 3, 4: 3, 5: 4 },
            3: { 1: 2, 2: 3, 3: 3, 4: 4, 5: 4 },
            4: { 1: 3, 2: 3, 3: 4, 4: 4, 5: 5 },
            5: { 1: 3, 2: 4, 3: 4, 4: 5, 5: 6 },
        };
        return matrix[urgency]?.[impact] ?? 3;
    };

    const handleUrgencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const val = Number(e.target.value);
        const updatedPriority = calculatePriority(val, formData.impact);
        setFormData(prev => ({
            ...prev,
            urgency: val,
            priority: hasManuallySetPriority ? prev.priority : updatedPriority
        }));
    };

    const handleImpactChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const val = Number(e.target.value);
        const updatedPriority = calculatePriority(formData.urgency, val);
        setFormData(prev => ({
            ...prev,
            impact: val,
            priority: hasManuallySetPriority ? prev.priority : updatedPriority
        }));
    };

    const handlePriorityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setHasManuallySetPriority(true);
        setFormData(prev => ({
            ...prev,
            priority: Number(e.target.value)
        }));
    };

    const resetPriorityCalculation = () => {
        setHasManuallySetPriority(false);
        setFormData(prev => ({
            ...prev,
            priority: calculatePriority(prev.urgency, prev.impact)
        }));
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const getItemName = (item: any) => {
        return item.completename || item.name || item.username || `ID #${item.id}`;
    };

    const validateForm = () => {
        if (!formData.name.trim()) return "Le titre du ticket est obligatoire.";
        if (!formData.content.trim()) return "La description du ticket est obligatoire.";
        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const errorMsg = validateForm();
        if (errorMsg) {
            setSubmitError(errorMsg);
            return;
        }

        setSubmitting(true);
        setSubmitError(null);
        setSubmitSuccess(false);

        try {
            const formattedOpeningDate = formData.openingDate
                ? formData.openingDate.replace('T', ' ') + ':00'
                : undefined;

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ticketPayload: any = {
                name: formData.name,
                content: formData.content,
                type: Number(formData.type),
                urgency: Number(formData.urgency),
                impact: Number(formData.impact),
                priority: Number(formData.priority),
                status: Number(formData.status),
                requesttypes_id: Number(formData.source),
                itilcategories_id: formData.category ? Number(formData.category) : undefined,
                locations_id: formData.location ? Number(formData.location) : undefined,
                entities_id: formData.entity ? Number(formData.entity) : undefined,
                _users_id_requester: formData.requester ? Number(formData.requester) : undefined,
                _users_id_observer: formData.observer ? Number(formData.observer) : undefined,
                _users_id_assign: formData.assigneeUser ? Number(formData.assigneeUser) : undefined,
                _groups_id_assign: formData.assigneeGroup ? Number(formData.assigneeGroup) : undefined,
                date: formattedOpeningDate,
                time_to_resolve: formData.dueDate || undefined,
                slas_id: formData.sla ? Number(formData.sla) : undefined,
                olas_ttr_id: formData.ola ? Number(formData.ola) : undefined,
                actiontime: formData.actiontime, // Durée totale en secondes
            };

            const linkedItems = linkedAssets
                .filter(a => a.itemtype && a.items_id)
                .map(a => ({
                    items_id: Number(a.items_id),
                    itemtype: a.itemtype
                }));

            const res = await ticketService.createTicket(ticketPayload, linkedItems);

            // Créer les lignes de coût après la création du ticket
            if (res.id) {
                for (const line of costLines) {
                    if (line.name || line.cost_fixed > 0 || line.cost_time > 0 || line.duration > 0) {
                        const costPayload: TicketCost = {
                            tickets_id: res.id,
                            name: line.name || 'Ligne de coût',
                            cost_fixed: line.cost_fixed,
                            cost_time: line.cost_time,
                            duration: line.duration,
                        };
                        await ticketCostService.createTicketCost(res.id, costPayload);
                    }
                }
            }

            setSubmitSuccess(true);
            setCreatedTicketId(res.id ?? null);

            // Réinitialiser le formulaire
            setFormData({
                name: '',
                content: '',
                type: 1,
                category: '',
                urgency: 3,
                impact: 3,
                priority: 3,
                status: 1,
                source: 1,
                openingDate: getCurrentDateTimeLocal(),
                dueDate: '',
                sla: '',
                ola: '',
                requester: '',
                observer: '',
                assigneeUser: '',
                assigneeGroup: '',
                entity: '',
                location: '',
                actiontime: 0,
            });
            setCostLines([{ name: '', cost_fixed: 0, cost_time: 0, duration: 0 }]);
            setLinkedAssets([{ itemtype: '', items_id: '' }]);
            setHasManuallySetPriority(false);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (err: any) {
            console.error(err);
            setSubmitError(err.message || "Erreur de création de ticket.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    if (loadingData) {
        return (
            <div className="page-container">
                <div className="glass-card loading-overlay">
                    <div className="spinner"></div>
                    <h2>Chargement</h2>
                </div>
            </div>
        );
    }

    return (
        <div className="page-container ticket-form-page">
            <div className="glass-card ticket-form-card">

                {submitSuccess && (
                    <div className="success-container">
                        <div className="success-icon-wrap">✓</div>
                        <h2 style={{ color: 'var(--text-h)' }}>Ticket créé avec succès !</h2>
                        <p className="subtitle" style={{ marginBottom: 12 }}>
                            Le ticket a été enregistré dans le système GLPI.
                        </p>
                        {createdTicketId && (
                            <div className="success-details">
                                <div className="success-detail-row">
                                    <span>ID du ticket</span>
                                    <strong>#{createdTicketId}</strong>
                                </div>
                                <div className="success-detail-row">
                                    <span>Coût total estimé</span>
                                    <strong>{calculateTotalCost().toFixed(2)} €</strong>
                                </div>
                                <div className="success-detail-row">
                                    <span>Durée totale</span>
                                    <strong>{formatDuration(calculateTotalDuration())}</strong>
                                </div>
                            </div>
                        )}
                        <button className="btn-nav" onClick={() => setSubmitSuccess(false)}>
                            Créer un autre ticket
                        </button>
                    </div>
                )}

                {!submitSuccess && (
                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: 32 }}>
                            <h1 className="gradient-title" style={{ margin: '0 0 8px 0', fontSize: 36 }}>Nouveau Ticket</h1>
                            <p style={{ margin: 0, fontSize: 15, color: 'var(--text)' }}>
                                Remplissez les détails du ticket pour le soumettre à l'assistance.
                            </p>
                        </div>

                        {submitError && (
                            <div className="alert alert-error">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                                <span>{submitError}</span>
                            </div>
                        )}

                        {loadError && (
                            <div className="alert alert-info">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
                                </svg>
                                <span>{loadError}</span>
                            </div>
                        )}

                        {/* SECTION 1: Général */}
                        <div className="form-section">
                            <h2 className="section-title">1. Informations Générales</h2>
                            <div className="form-grid">
                                <div className="form-group full-width">
                                    <label className="form-label">Titre <span className="required-star">*</span></label>
                                    <input type="text" name="name" value={formData.name} onChange={handleInputChange} className="form-control" placeholder="Saisissez le titre du ticket..." required />
                                </div>

                                <div className="form-group full-width">
                                    <label className="form-label">Description <span className="required-star">*</span></label>
                                    <textarea name="content" value={formData.content} onChange={handleInputChange} className="form-control" placeholder="Décrivez en détail le problème ou la demande..." required rows={5} />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Type de ticket</label>
                                    <select name="type" value={formData.type} onChange={handleInputChange} className="form-control">
                                        {ticketTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Catégorie</label>
                                    <select name="category" value={formData.category} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner une catégorie --</option>
                                        {categories.map(c => <option key={c.id} value={c.id}>{getItemName(c)}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Source de la demande</label>
                                    <select name="source" value={formData.source} onChange={handleInputChange} className="form-control">
                                        {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Statut</label>
                                    <select name="status" value={formData.status} onChange={handleInputChange} className="form-control">
                                        {statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* SECTION 2: Priorité & SLAs */}
                        <div className="form-section">
                            <h2 className="section-title">2. Urgences & Délais (SLA/OLA)</h2>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label className="form-label">Urgence</label>
                                    <select name="urgency" value={formData.urgency} onChange={handleUrgencyChange} className="form-control">
                                        {urgencies.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Impact</label>
                                    <select name="impact" value={formData.impact} onChange={handleImpactChange} className="form-control">
                                        {impacts.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                        <span>Priorité</span>
                                        {hasManuallySetPriority && (
                                            <button type="button" onClick={resetPriorityCalculation} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 11, padding: 0 }}>
                                                Réinitialiser
                                            </button>
                                        )}
                                    </label>
                                    <select name="priority" value={formData.priority} onChange={handlePriorityChange} className="form-control">
                                        {priorities.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                    <div className="priority-badge-info">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
                                        </svg>
                                        <span>{hasManuallySetPriority ? "Saisie manuelle" : "Priorité calculée automatiquement"}</span>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Date d'ouverture</label>
                                    <input type="datetime-local" name="openingDate" value={formData.openingDate} onChange={handleInputChange} className="form-control" required />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Date d'échéance</label>
                                    <input type="datetime-local" name="dueDate" value={formData.dueDate} onChange={handleInputChange} className="form-control" />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">SLA</label>
                                    <select name="sla" value={formData.sla} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner un SLA --</option>
                                        {slas.map(s => <option key={s.id} value={s.id}>{getItemName(s)}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">OLA</label>
                                    <select name="ola" value={formData.ola} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner un OLA --</option>
                                        {olas.map(o => <option key={o.id} value={o.id}>{getItemName(o)}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* SECTION 3: Acteurs & structure */}
                        <div className="form-section">
                            <h2 className="section-title">3. Acteurs & Affectations</h2>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label className="form-label">Demandeur (Utilisateur)</label>
                                    <select name="requester" value={formData.requester} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner un demandeur --</option>
                                        {users.map(u => <option key={u.id} value={u.id}>{getItemName(u)}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Observateur (Utilisateur)</label>
                                    <select name="observer" value={formData.observer} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner un observateur --</option>
                                        {users.map(u => <option key={u.id} value={u.id}>{getItemName(u)}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Assigné à (Utilisateur)</label>
                                    <select name="assigneeUser" value={formData.assigneeUser} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner un technicien --</option>
                                        {users.map(u => <option key={u.id} value={u.id}>{getItemName(u)}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Assigné à (Groupe)</label>
                                    <select name="assigneeGroup" value={formData.assigneeGroup} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner un groupe --</option>
                                        {groups.map(g => <option key={g.id} value={g.id}>{getItemName(g)}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Entité</label>
                                    <select name="entity" value={formData.entity} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner une entité --</option>
                                        {entities.map(e => <option key={e.id} value={e.id}>{getItemName(e)}</option>)}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Lieu</label>
                                    <select name="location" value={formData.location} onChange={handleInputChange} className="form-control">
                                        <option value="">-- Sélectionner un lieu --</option>
                                        {locations.map(l => <option key={l.id} value={l.id}>{getItemName(l)}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* SECTION 4: Coûts du ticket */}
                        <div className="form-section">
                            <h2 className="section-title">4. Coûts du ticket</h2>
                            <div className="costs-container">
                                <div className="costs-header">
                                    <div className="cost-col-name">Nom / Description</div>
                                    <div className="cost-col-fixed">Coût fixe (€)</div>
                                    <div className="cost-col-time">Coût horaire (€/h)</div>
                                    <div className="cost-col-duration">Durée (HH:MM:SS)</div>
                                    <div className="cost-col-subtotal">Sous-total (€)</div>
                                    <div className="cost-col-actions"></div>
                                </div>
                                {costLines.map((line, index) => {
                                    const subtotal = line.cost_fixed + (line.duration / 3600) * line.cost_time;
                                    const durationStr = formatDuration(line.duration);

                                    return (
                                        <div key={index} className="costs-row">
                                            <div className="cost-col-name">
                                                <input
                                                    type="text"
                                                    value={line.name}
                                                    onChange={(e) => handleCostLineChange(index, 'name', e.target.value)}
                                                    placeholder="Nom de la prestation"
                                                    className="form-control"
                                                />
                                            </div>
                                            <div className="cost-col-fixed">
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    value={line.cost_fixed}
                                                    onChange={(e) => handleCostLineChange(index, 'cost_fixed', parseFloat(e.target.value) || 0)}
                                                    placeholder="0.00"
                                                    className="form-control"
                                                />
                                            </div>
                                            <div className="cost-col-time">
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    value={line.cost_time}
                                                    onChange={(e) => handleCostLineChange(index, 'cost_time', parseFloat(e.target.value) || 0)}
                                                    placeholder="0.00"
                                                    className="form-control"
                                                />
                                            </div>
                                            <div className="cost-col-duration">
                                                <input
                                                    type="text"
                                                    value={durationStr}
                                                    onChange={(e) => handleCostLineChange(index, 'duration', parseDuration(e.target.value))}
                                                    placeholder="00:00:00"
                                                    className="form-control"
                                                />
                                            </div>
                                            <div className="cost-col-subtotal">
                                                <span className="subtotal-value">{subtotal.toFixed(2)} €</span>
                                            </div>
                                            <div className="cost-col-actions">
                                                {costLines.length > 1 && (
                                                    <button type="button" onClick={() => removeCostLine(index)} className="btn-remove">
                                                        ✕
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                                <button type="button" onClick={addCostLine} className="btn-add-cost">
                                    + Ajouter une ligne de coût
                                </button>
                            </div>

                            <div className="costs-total">
                                <div className="total-row">
                                    <span>Durée totale du ticket :</span>
                                    <strong>{formatDuration(calculateTotalDuration())}</strong>
                                </div>
                                <div className="total-row">
                                    <span>Coût total estimé :</span>
                                    <strong className="total-amount">{calculateTotalCost().toFixed(2)} €</strong>
                                </div>
                            </div>
                        </div>

                        {/* SECTION 5: Matériel lié */}
                        <div className="form-section" style={{ marginBottom: 40 }}>
                            <h2 className="section-title">5. Matériel lié</h2>
                            {linkedAssets.map((asset, index) => (
                                <div key={index} className="form-grid" style={{ marginBottom: 16, position: 'relative', padding: 16, border: '1px solid var(--border)', borderRadius: 8, background: 'var(--bg-card)' }}>
                                    {linkedAssets.length > 1 && (
                                        <button type="button" onClick={() => removeLinkedAsset(index)} className="btn-remove" style={{ position: 'absolute', top: 8, right: 8, fontSize: 16, zIndex: 10 }}>✕</button>
                                    )}
                                    <div className="form-group">
                                        <label className="form-label">Type d'actif associé</label>
                                        <select 
                                            value={asset.itemtype} 
                                            onChange={(e) => handleLinkedAssetChange(index, 'itemtype', e.target.value)} 
                                            className="form-control"
                                        >
                                            <option value="">-- Sélectionner un type d'actif --</option>
                                            {assetTypes.sort().map(type => (
                                                <option key={type} value={type}>{type}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Actif spécifique</label>
                                        <select 
                                            value={asset.items_id} 
                                            onChange={(e) => handleLinkedAssetChange(index, 'items_id', e.target.value)} 
                                            className="form-control" 
                                            disabled={!asset.itemtype}
                                        >
                                            <option value="">{asset.itemtype ? "-- Sélectionner l'équipement --" : "-- Choisissez d'abord un type d'actif --"}</option>
                                            {getFilteredAssetsForType(asset.itemtype).map(a => (
                                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                                <option key={a.id} value={a.id}>{getItemName(a)} {(a as any).serial ? `(S/N: ${(a as any).serial})` : ''}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            ))}
                            <button type="button" onClick={addLinkedAsset} className="btn-add-cost" style={{ width: 'auto' }}>
                                + Ajouter un autre équipement
                            </button>
                        </div>

                        <div className="form-actions" style={{ justifyContent: 'flex-end' }}>
                            <button type="submit" className="btn-nav" disabled={submitting} style={{ width: '200px' }}>
                                {submitting ? 'Création en cours...' : 'Créer le ticket'}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
          .ticket-form-page { max-width: 1000px; margin: 0 auto; padding: 40px 24px; }
          .ticket-form-card { text-align: left; }
          .form-section { margin-bottom: 36px; border-bottom: 1px solid var(--border); padding-bottom: 24px; }
          .section-title { font-size: 18px; font-weight: 600; color: var(--text-h); margin-bottom: 20px; }
          .form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
          .full-width { grid-column: span 2; }
          .form-group { display: flex; flex-direction: column; gap: 8px; }
          
          /* Styles pour les coûts */
          .costs-container { background: var(--bg-card); border: 1px solid var(--border); border-radius: 8px; padding: 16px; margin-bottom: 16px; }
          .costs-header { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr 40px; gap: 8px; margin-bottom: 12px; font-size: 12px; font-weight: 600; color: var(--text-muted); padding-bottom: 8px; border-bottom: 1px solid var(--border); }
          .costs-row { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr 40px; gap: 8px; margin-bottom: 8px; align-items: center; }
          .cost-col-name input, .cost-col-fixed input, .cost-col-time input, .cost-col-duration input { width: 100%; }
          .subtotal-value { font-weight: 600; color: var(--accent); }
          .btn-remove { background: none; border: none; color: #ef4444; cursor: pointer; font-size: 18px; padding: 4px; }
          .btn-remove:hover { color: #dc2626; }
          .btn-add-cost { background: none; border: 1px dashed var(--border); color: var(--accent); padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; margin-top: 8px; width: 100%; }
          .btn-add-cost:hover { background: var(--bg-hover); }
          .costs-total { background: var(--bg-card); border: 1px solid var(--border); border-radius: 8px; padding: 16px; margin-top: 8px; }
          .total-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; }
          .total-row:first-child { border-bottom: 1px solid var(--border); }
          .total-amount { font-size: 20px; font-weight: 700; color: var(--accent); }
          .success-details { margin: 16px 0; padding: 12px; background: var(--bg-card); border-radius: 8px; }
          .success-detail-row { display: flex; justify-content: space-between; padding: 6px 0; }
          
          @media (max-width: 900px) {
              .costs-header, .costs-row { grid-template-columns: 1fr; gap: 4px; }
              .costs-header { display: none; }
              .costs-row { margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border); }
          }
          @media (max-width: 768px) { .form-grid { grid-template-columns: 1fr; } .full-width { grid-column: span 1; } }
        `
            }} />
        </div>
    );
}