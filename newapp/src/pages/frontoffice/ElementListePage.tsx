/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { elementService, type Element, type ElementFilters } from '../../services/IElementService';

export default function ElementListePage() {
    const navigate = useNavigate();
    const [elements, setElements] = useState<Element[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [filters, setFilters] = useState<ElementFilters>({
        itemtype: '',
        status: '',
        name: '',
        is_deleted: false
    });
    const [statuses, setStatuses] = useState<{ id: number, name: string }[]>([]);

    const loadElements = useCallback(async (currentFilters: ElementFilters) => {
        setLoading(true);
        try {
            const data = await elementService.getAll(currentFilters);
            setElements(data);
        } catch (error) {
            console.error("Erreur lors du chargement des éléments:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadElements(filters);
    }, [filters, loadElements]);

    useEffect(() => {
        const loadStatuses = async () => {
            const data = await elementService.getStatuses();
            setStatuses(data);
        };
        loadStatuses();
    }, []);

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
        }));
    };

    const handleReset = () => {
        setFilters({ itemtype: '', status: '', name: '', is_deleted: false });
    };

    const handleViewDetails = (element: Element) => {
        navigate(`/frontoffice/elementdetail/${element.itemtype}/${element.id}`);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const renderValue = (val: any) => {
        if (!val) return 'N/A';
        if (typeof val === 'object') return val.name || val.completename || 'Objet';
        return val;
    };

    const formatDate = (dateStr?: string) => {
        if (!dateStr) return 'N/A';
        try {
            return new Date(dateStr).toLocaleDateString('fr-FR');
        } catch {
            return dateStr;
        }
    };

    return (
        <div className="el-page">
            <h1>Liste des Éléments</h1>

            <div className="el-filters">
                <input name="name" placeholder="Nom..." value={filters.name as string || ''} onChange={handleFilterChange} />
                <select name="itemtype" value={filters.itemtype as string} onChange={handleFilterChange}>
                    <option value="">Tous types</option>
                    <option value="Computer">Ordinateur</option>
                    <option value="Monitor">Moniteur</option>
                    <option value="NetworkEquipment">Équipement réseau</option>
                    <option value="Peripheral">Périphérique</option>
                    <option value="Phone">Téléphone</option>
                </select>
                <select name="status" value={filters.status as string} onChange={handleFilterChange}>
                    <option value="">Tous statuts</option>
                    {statuses.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
                <button className="el-btn-primary" onClick={() => loadElements(filters)}>Rechercher</button>
                <button className="el-btn-secondary" onClick={handleReset}>Réinitialiser</button>
            </div>

            <div className="el-table-wrap">
                <table className="el-table">
                    <thead>
                        <tr>
                            <th>Nom</th>
                            <th>Type</th>
                            <th>Statut</th>
                            <th>Date création</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={5} className="el-empty">Chargement...</td></tr>
                        ) : elements.length === 0 ? (
                            <tr><td colSpan={5} className="el-empty">Aucun résultat.</td></tr>
                        ) : (
                            elements.map((el) => (
                                <tr key={el.id}>
                                    <td className="el-title-cell">{el.name}</td>
                                    <td><span className="el-badge-type">{el.itemtype}</span></td>
                                    <td>{renderValue(el.status)}</td>
                                    <td>{formatDate(el.date_creation)}</td>
                                    <td>
                                        <button
                                            className="el-btn-detail"
                                            onClick={() => handleViewDetails(el)}
                                        >
                                            Détails
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <style>{`
                .el-page { padding: 24px; max-width: 1400px; margin: 0 auto; }
                .el-page h1 { margin-bottom: 20px; font-size: 24px; color: #e5e7eb; }
                .el-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; align-items: center; }
                .el-filters input, .el-filters select { padding: 8px 12px; border: 1px solid #2d2d3a; border-radius: 4px; font-size: 14px; background: #1f2028; color: #e5e7eb; }
                .el-btn-primary { padding: 8px 16px; border: none; background: #3b82f6; color: #fff; border-radius: 4px; font-weight: 500; cursor: pointer; }
                .el-btn-primary:hover { background: #2563eb; }
                .el-btn-secondary { padding: 8px 16px; border: 1px solid #2d2d3a; background: #1f2028; color: #cbd5e1; border-radius: 4px; cursor: pointer; }
                .el-btn-secondary:hover { background: #2a2b35; }
                .el-btn-detail { padding: 6px 12px; background: transparent; border: 1px solid #3b82f6; border-radius: 4px; color: #3b82f6; cursor: pointer; font-size: 13px; }
                .el-btn-detail:hover { background: #3b82f6; color: #fff; }
                .el-table-wrap { width: 100%; overflow-x: auto; background: #1f2028; border: 1px solid #2e303a; border-radius: 8px; }
                .el-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 14px; color: #cbd5e1; }
                .el-table th, .el-table td { padding: 12px 16px; border-bottom: 1px solid #2e303a; }
                .el-table th { background: #2a2b35; font-weight: 600; color: #f3f4f6; }
                .el-empty { text-align: center; padding: 40px; color: #6b7280; font-style: italic; }
                .el-title-cell { font-weight: 500; color: #f3f4f6; }
                .el-badge-type { background: #1e293b; color: #93c5fd; padding: 2px 8px; border-radius: 9999px; font-size: 12px; font-weight: 500; }
                @media (prefers-color-scheme: light) {
                    .el-page h1 { color: #111827; }
                    .el-filters input, .el-filters select { background: #fff; border-color: #d1d5db; color: #333; }
                    .el-btn-secondary { background: #fff; border-color: #d1d5db; color: #333; }
                    .el-btn-secondary:hover { background: #f5f5f5; }
                    .el-table-wrap { background: #fff; border-color: #e5e7eb; }
                    .el-table { color: #374151; }
                    .el-table th { background: #f8fafc; color: #111827; }
                    .el-table td { border-bottom-color: #edf2f7; }
                    .el-title-cell { color: #111827; }
                }
            `}</style>
        </div>
    );
}