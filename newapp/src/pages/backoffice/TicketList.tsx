/* eslint-disable no-useless-assignment */
import { useEffect, useState, useMemo } from 'react';
import { ticketService, type Ticket, type TicketFilters } from '../../services/TicketService';

/* ── Lookups ─────────────────────────────────────────────────── */
const priorities: Record<number, string> = {
  1: "Très basse",
  2: "Basse",
  3: "Moyenne",
  4: "Haute",
  5: "Très haute",
  6: "Majeure",
};

const urgencyLabels: Record<number, string> = {
  1: "Très faible",
  2: "Faible",
  3: "Moyenne",
  4: "Forte",
  5: "Très forte",
};

const impactLabels: Record<number, string> = {
  1: "Très faible",
  2: "Faible",
  3: "Moyen",
  4: "Fort",
  5: "Très fort",
};

const typeLabels: Record<number, string> = {
  1: "Incident",
  2: "Demande",
};

/* ── Helpers ─────────────────────────────────────────────────── */
type SortField = 'id' | 'name' | 'status' | 'date_mod' | 'date' | 'priority' | 'urgency' | 'impact' | 'requester' | 'technician' | 'category' | 'type' | 'entity';
type SortDir = 'asc' | 'desc';

function getFieldText(ticket: Ticket, field: string): string {
  const val = ticket[field as keyof Ticket];
  if (val === null || val === undefined) return '';
  if (typeof val === 'object' && val !== null) {
    const obj = val as Record<string, unknown>;
    if ('name' in obj) return String(obj.name);
    if ('completename' in obj) return String(obj.completename);
    return '';
  }
  return String(val);
}

function getRequester(ticket: Ticket): string {
  if (ticket.user_recipient && typeof ticket.user_recipient === 'object' && 'name' in ticket.user_recipient) {
    const recipient = ticket.user_recipient;
    return typeof recipient.name === 'string' ? recipient.name : '';
  }
  return '';
}

function getTechnician(ticket: Ticket): string {
  if (Array.isArray(ticket.team)) {
    const tech = ticket.team.find((m: unknown) => {
      if (typeof m === 'object' && m !== null && 'type' in m) {
        const member = m as Record<string, unknown>;
        return member.type === 'technician' || member.type === 2;
      }
      return false;
    });
    if (tech && typeof tech === 'object' && 'name' in tech) {
      return String((tech as Record<string, unknown>).name);
    }
  }
  return '';
}

function getCategory(ticket: Ticket): string {
  if (ticket.category && typeof ticket.category === 'object') {
    const obj = ticket.category as Record<string, unknown>;
    if ('completename' in obj) return String(obj.completename);
    if ('name' in obj) return String(obj.name);
  }
  return '';
}

function getEntity(ticket: Ticket): string {
  if (ticket.entity && typeof ticket.entity === 'object') {
    const obj = ticket.entity as unknown as Record<string, unknown>;
    if ('completename' in obj) return String(obj.completename);
    if ('name' in obj) return String(obj.name);
  }
  return '';
}

function getTicketType(ticket: Ticket): string {
  const typeId = ticket.type;
  if (typeId && typeLabels[typeId]) {
    return typeLabels[typeId];
  }
  return '';
}

function getUrgency(ticket: Ticket): string {
  const urgencyId = ticket.urgency;
  if (urgencyId && urgencyLabels[urgencyId]) {
    return urgencyLabels[urgencyId];
  }
  return '';
}

function getImpact(ticket: Ticket): string {
  const impactId = ticket.impact;
  if (impactId && impactLabels[impactId]) {
    return impactLabels[impactId];
  }
  return '';
}

function formatDate(d: string | null | undefined): string {
  if (!d) return '';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleString('fr-FR', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

/* ── Component ───────────────────────────────────────────────── */
export default function TicketList() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterName, setFilterName] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('');
  const [filterImpact, setFilterImpact] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterEntity, setFilterEntity] = useState('');
  const [filterRequester, setFilterRequester] = useState('');
  const [filterTechnician, setFilterTechnician] = useState('');

  // Sort
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  // Pagination
  const [page, setPage] = useState(1);
  const perPage = 20;

  // États pour les listes déroulantes dynamiques
  const [uniqueStatuses, setUniqueStatuses] = useState<string[]>([]);
  const [uniqueCategories, setUniqueCategories] = useState<string[]>([]);
  const [uniqueEntities, setUniqueEntities] = useState<string[]>([]);
  const [uniqueRequesters, setUniqueRequesters] = useState<string[]>([]);
  const [uniqueTechnicians, setUniqueTechnicians] = useState<string[]>([]);

  /* ── Fetch ─────────────────────────────────────────────────── */
  const fetchTickets = async (filters?: TicketFilters) => {
    setLoading(true);
    try {
      const data = await ticketService.getAll(filters);
      setTickets(data);
      setError(null);

      // Mettre à jour les listes déroulantes dynamiques
      const statusSet = new Set<string>();
      const categorySet = new Set<string>();
      const entitySet = new Set<string>();
      const requesterSet = new Set<string>();
      const technicianSet = new Set<string>();

      data.forEach(t => {
        const status = getFieldText(t, 'status');
        if (status) statusSet.add(status);

        const category = getCategory(t);
        if (category) categorySet.add(category);

        const entity = getEntity(t);
        if (entity) entitySet.add(entity);

        const requester = getRequester(t);
        if (requester) requesterSet.add(requester);

        const technician = getTechnician(t);
        if (technician) technicianSet.add(technician);
      });

      setUniqueStatuses(Array.from(statusSet).sort());
      setUniqueCategories(Array.from(categorySet).sort());
      setUniqueEntities(Array.from(entitySet).sort());
      setUniqueRequesters(Array.from(requesterSet).sort());
      setUniqueTechnicians(Array.from(technicianSet).sort());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors du chargement des tickets");
    } finally {
      setLoading(false);
    }
  };

  /* ── Initial load ──────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    const loadInitial = async () => {
      try {
        const data = await ticketService.getAll();
        if (!cancelled) {
          setTickets(data);
          setError(null);

          const statusSet = new Set<string>();
          const categorySet = new Set<string>();
          const entitySet = new Set<string>();
          const requesterSet = new Set<string>();
          const technicianSet = new Set<string>();

          data.forEach(t => {
            const status = getFieldText(t, 'status');
            if (status) statusSet.add(status);

            const category = getCategory(t);
            if (category) categorySet.add(category);

            const entity = getEntity(t);
            if (entity) entitySet.add(entity);

            const requester = getRequester(t);
            if (requester) requesterSet.add(requester);

            const technician = getTechnician(t);
            if (technician) technicianSet.add(technician);
          });

          setUniqueStatuses(Array.from(statusSet).sort());
          setUniqueCategories(Array.from(categorySet).sort());
          setUniqueEntities(Array.from(entitySet).sort());
          setUniqueRequesters(Array.from(requesterSet).sort());
          setUniqueTechnicians(Array.from(technicianSet).sort());
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Erreur lors du chargement des tickets");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadInitial();
    return () => { cancelled = true; };
  }, []);

  const handleApplyFilters = () => {
    console.log("appel au backend avec les états :", { filterName, filterPriority, filterStatus, filterDate, filterUrgency, filterImpact, filterType, filterCategory, filterEntity, filterRequester, filterTechnician });
    const filters: TicketFilters = {};
    if (filterName) filters.name = filterName;
    if (filterPriority) filters.priority = Number(filterPriority);
    if (filterStatus) filters.status = filterStatus;
    if (filterDate) filters.date = filterDate;
    if (filterUrgency) filters.urgency = Number(filterUrgency);
    if (filterImpact) filters.impact = Number(filterImpact);
    if (filterType) filters.type = Number(filterType);
    if (filterCategory && filterCategory !== 'Toutes') filters.category = filterCategory;
    if (filterEntity && filterEntity !== 'Toutes') filters.entity = filterEntity;
    if (filterRequester && filterRequester !== 'Tous') filters.user_recipient = filterRequester;
    if (filterTechnician && filterTechnician !== 'Tous') filters.technician = filterTechnician;

    setPage(1);

    const cleanFilters = Object.fromEntries(
      Object.entries(filters).filter(([, val]) => val !== undefined && val !== null && val !== '')
    );

    console.log("Filtres nettoyés avant fetchTickets:", cleanFilters);
    fetchTickets(Object.keys(cleanFilters).length > 0 ? cleanFilters : undefined);
  };

  const handleResetFilters = () => {
    setFilterName('');
    setFilterPriority('');
    setFilterStatus('');
    setFilterDate('');
    setFilterUrgency('');
    setFilterImpact('');
    setFilterType('');
    setFilterCategory('');
    setFilterEntity('');
    setFilterRequester('');
    setFilterTechnician('');
    setPage(1);
    fetchTickets();
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
    setPage(1);
  };

  /* ── Tri côté client ───────────────────────────────────────── */
  const sortedTickets = useMemo(() => {
    return [...tickets].sort((a, b) => {
      let valA: string | number = '';
      // eslint-disable-next-line no-useless-assignment
      let valB: string | number = '';

      if (sortField === 'requester') {
        valA = getRequester(a);
        valB = getRequester(b);
      } else if (sortField === 'technician') {
        valA = getTechnician(a);
        valB = getTechnician(b);
      } else if (sortField === 'category') {
        valA = getCategory(a);
        valB = getCategory(b);
      } else if (sortField === 'entity') {
        valA = getEntity(a);
        valB = getEntity(b);
      } else if (sortField === 'type') {
        valA = getTicketType(a);
        valB = getTicketType(b);
      } else if (sortField === 'urgency') {
        valA = getUrgency(a);
        valB = getUrgency(b);
      } else if (sortField === 'impact') {
        valA = getImpact(a);
        valB = getImpact(b);
      } else if (sortField === 'priority') {
        valA = a.priority ?? 3;
        valB = b.priority ?? 3;
      } else if (sortField === 'id') {
        valA = a.id ?? 0;
        valB = b.id ?? 0;
      } else {
        valA = getFieldText(a, sortField);
        valB = getFieldText(b, sortField);
      }

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDir === 'asc' ? valA - valB : valB - valA;
      }

      const cmp = String(valA).localeCompare(String(valB));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [tickets, sortField, sortDir]);

  /* ── Pagination ────────────────────────────────────────────── */
  const totalPages = Math.max(1, Math.ceil(sortedTickets.length / perPage));
  const pagedTickets = sortedTickets.slice((page - 1) * perPage, page * perPage);

  return (
    <div className="tl-page bo-content">
      {/* Filters */}
      <div className="tl-filters">
        <div className="tl-filters-row">
          <input
            type="text"
            placeholder="Filtrer par titre..."
            value={filterName}
            onChange={e => setFilterName(e.target.value)}
          />
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="">Toutes priorités</option>
            {Object.entries(priorities).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">Tous statuts</option>
            {uniqueStatuses.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="date"
            placeholder="Date"
            value={filterDate}
            onChange={e => setFilterDate(e.target.value)}
          />
        </div>

        <div className="tl-filters-row">
          <select value={filterUrgency} onChange={e => setFilterUrgency(e.target.value)}>
            <option value="">Toutes urgences</option>
            {Object.entries(urgencyLabels).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select value={filterImpact} onChange={e => setFilterImpact(e.target.value)}>
            <option value="">Tous impacts</option>
            {Object.entries(impactLabels).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="">Tous types</option>
            <option value="1">Incident</option>
            <option value="2">Demande</option>
          </select>
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
            <option value="">Toutes catégories</option>
            {uniqueCategories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="tl-filters-row">
          <select value={filterEntity} onChange={e => setFilterEntity(e.target.value)}>
            <option value="">Toutes entités</option>
            {uniqueEntities.map(e => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
          <select value={filterRequester} onChange={e => setFilterRequester(e.target.value)}>
            <option value="">Tous demandeurs</option>
            {uniqueRequesters.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <select value={filterTechnician} onChange={e => setFilterTechnician(e.target.value)}>
            <option value="">Tous techniciens</option>
            {uniqueTechnicians.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <button className="tl-btn-primary" onClick={handleApplyFilters}>Filtrer</button>
          <button className="tl-btn-secondary" onClick={handleResetFilters}>Réinitialiser</button>
        </div>
      </div>

      {error && <div className="tl-error">{error}</div>}

      {/* Table wrapping */}
      <div className="tl-table-wrap">
        <table className="tl-table">
          <thead>
            <tr>
              <th onClick={() => toggleSort('id')}>ID {sortField === 'id' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('name')}>Titre {sortField === 'name' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('status')}>Statut {sortField === 'status' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('date_mod')}>Dernière mod. {sortField === 'date_mod' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('date')}>Ouverture {sortField === 'date' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('priority')}>Priorité {sortField === 'priority' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('urgency')}>Urgence {sortField === 'urgency' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('impact')}>Impact {sortField === 'impact' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('type')}>Type {sortField === 'type' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('requester')}>Demandeur {sortField === 'requester' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('technician')}>Technicien {sortField === 'technician' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('category')}>Catégorie {sortField === 'category' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => toggleSort('entity')}>Entité {sortField === 'entity' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={14} className="tl-empty">Chargement des tickets...</td></tr>
            )}
            {!loading && pagedTickets.length === 0 && (
              <tr><td colSpan={14} className="tl-empty">Aucun ticket trouvé.</td></tr>
            )}
            {!loading && pagedTickets.map(ticket => (
              <tr key={ticket.id}>
                <td>{ticket.id}</td>
                <td><span className="tl-title-cell">{ticket.name}</span></td>
                <td><span className="tl-badge-status">{getFieldText(ticket, 'status') || 'Inconnu'}</span></td>
                <td>{formatDate(ticket.date_mod)}</td>
                <td>{formatDate(ticket.date)}</td>
                <td>{priorities[ticket.priority ?? 3] ?? ticket.priority}</td>
                <td>{getUrgency(ticket)}</td>
                <td>{getImpact(ticket)}</td>
                <td>{getTicketType(ticket)}</td>
                <td>{getRequester(ticket)}</td>
                <td>{getTechnician(ticket)}</td>
                <td>{getCategory(ticket)}</td>
                <td>{getEntity(ticket)}</td>
                <td>
                  <button
                    className="tl-btn-action"
                    onClick={() => window.location.href = `/backoffice/tickets/${ticket.id}`}
                  >
                    Détails
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination wrapper */}
      {totalPages > 1 && (
        <div className="tl-pagination">
          <div className="tl-page-info">
            Page {page} sur {totalPages} ({sortedTickets.length} tickets)
          </div>
          <div className="tl-pages">
            <button disabled={page <= 1} onClick={() => setPage(1)}>«</button>
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>›</button>
            <button disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</button>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
        .tl-page { padding: 24px; max-width: 1600px; margin: 0 auto; }
        .tl-filters { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
        .tl-filters-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
        .tl-filters-row:last-child { margin-bottom: 0; }
        .tl-filters input, .tl-filters select { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; background: #ffffff; min-width: 140px; }
        .tl-filters input:focus, .tl-filters select:focus { outline: none; border-color: #94a3b8; }
        .tl-btn-primary { padding: 8px 20px; border: 1px solid #cbd5e1; background: #f1f5f9; color: #1e293b; border-radius: 6px; font-weight: 500; cursor: pointer; font-size: 13px; }
        .tl-btn-primary:hover { background: #e2e8f0; }
        .tl-btn-secondary { padding: 8px 16px; border: 1px solid #cbd5e1; background: #ffffff; color: #475569; border-radius: 6px; cursor: pointer; font-size: 13px; }
        .tl-btn-secondary:hover { background: #f8fafc; }
        .tl-table-wrap { width: 100%; overflow-x: auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; }
        .tl-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; color: #334155; }
        .tl-table th, .tl-table td { padding: 12px 12px; border-bottom: 1px solid #e2e8f0; }
        .tl-table th { background: #f8fafc; font-weight: 600; cursor: pointer; user-select: none; white-space: nowrap; }
        .tl-table th:hover { background: #f1f5f9; }
        .tl-empty { text-align: center; padding: 40px; color: #64748b; font-style: italic; }
        .tl-title-cell { font-weight: 500; color: #0f172a; }
        .tl-badge-status { background: #f1f5f9; color: #334155; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 500; }
        .tl-btn-action { padding: 4px 10px; background: transparent; border: 1px solid #cbd5e1; border-radius: 4px; color: #475569; cursor: pointer; font-size: 12px; }
        .tl-btn-action:hover { background: #f8fafc; }
        .tl-error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 12px; border-radius: 6px; margin-bottom: 16px; font-size: 13px; }
        .tl-pagination { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
        .tl-page-info { font-size: 13px; color: #64748b; }
        .tl-pages { display: flex; gap: 4px; }
        .tl-pages button { min-width: 32px; height: 32px; border: 1px solid #cbd5e1; border-radius: 4px; background: #ffffff; font-size: 13px; cursor: pointer; color: #334155; }
        .tl-pages button:hover:not(:disabled) { background: #f8fafc; }
        .tl-pages button:disabled { opacity: 0.4; cursor: not-allowed; }

        @media (max-width: 1200px) {
          .tl-table th, .tl-table td { padding: 8px 8px; }
          .tl-filters input, .tl-filters select { min-width: 120px; }
        }

        @media (prefers-color-scheme: dark) {
          .tl-page { background: #121212; }
          .tl-filters { background: #1e1e2a; border-color: #2d2d3a; }
          .tl-filters input, .tl-filters select { background: #2a2a35; border-color: #3d3d4a; color: #e2e8f0; }
          .tl-filters input:focus, .tl-filters select:focus { border-color: #5a5a70; }
          .tl-btn-primary { background: #2a2a35; border-color: #3d3d4a; color: #e2e8f0; }
          .tl-btn-primary:hover { background: #353540; }
          .tl-btn-secondary { background: #1e1e2a; border-color: #3d3d4a; color: #cbd5e1; }
          .tl-btn-secondary:hover { background: #2a2a35; }
          .tl-table-wrap { background: #1e1e2a; border-color: #2d2d3a; }
          .tl-table { color: #cbd5e1; }
          .tl-table th { background: #252530; color: #f1f5f9; }
          .tl-table th:hover { background: #2d2d3a; }
          .tl-table td { border-bottom-color: #2d2d3a; }
          .tl-title-cell { color: #f1f5f9; }
          .tl-badge-status { background: #2a2a35; color: #cbd5e1; }
          .tl-btn-action { color: #cbd5e1; border-color: #475569; }
          .tl-btn-action:hover { background: #2a2a35; }
          .tl-error { background: #2a1a1a; border-color: #3d2a2a; color: #fca5a5; }
          .tl-page-info { color: #94a3b8; }
          .tl-pages button { background: #1e1e2a; border-color: #3d3d4a; color: #e2e8f0; }
          .tl-pages button:hover:not(:disabled) { background: #2a2a35; }
        }
      ` }} />
    </div>
  );
}