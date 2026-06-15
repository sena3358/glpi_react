/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DemoStatutTicketService, type StatutTicket } from '../../services/DemoStatutTicketService';
import { CoutTicketService } from '../../services/CoutTicketService';
import { ticketService, type Ticket } from '../../services/TicketService';
import { userService, type User } from '../../services/UserService';
import { fetchGLPILegacy } from '../../services/fetchGLPI';

export default function TicketKanbanPage() {
  const [statuts, setStatuts] = useState<StatutTicket[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [new_cout, setNew_cout] = useState(0);
  const [pourcentage, setPourcentage] = useState(0);

  const [draggedTicket, setDraggedTicket] = useState<Ticket | null>(null);

  // Modals state
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [solutionModalOpen, setSolutionModalOpen] = useState(false);
  const [solutionText, setSolutionText] = useState('');
  const [pendingStatusChange, setPendingStatusChange] = useState<{ ticketId: number, newGlpiId: number } | null>(null);

  // Assign user modal state
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | ''>('');
  const [pendingAssign, setPendingAssign] = useState<{ ticketId: number; currentTechId?: number } | null>(null);
  const [assignSaving, setAssignSaving] = useState(false);
  const statu_glpi_name = [
    { id: 1, name: "Nouveau" },
    { id: 2, name: "En cours" },
    { id: 6, name: "Terminer" },
  ];

  const navigate = useNavigate();

  const loadData = async () => {
    setLoading(true);
    try {
      const [fetchedStatuts, fetchedTickets] = await Promise.all([
        DemoStatutTicketService.getAll(),
        ticketService.getAll({ limit: 9999, range: '0-9999' })
      ]);
      setStatuts(fetchedStatuts);
      setTickets(fetchedTickets);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDragStart = (ticket: Ticket) => {
    setDraggedTicket(ticket);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
  };

  const handleDrop = async (e: React.DragEvent, targetGlpiId: number) => {
    e.preventDefault();
    if (!draggedTicket || !draggedTicket.id) return;

    const currentStatusId = draggedTicket.status?.id;
    if (Number(currentStatusId) === Number(targetGlpiId)) {
      setDraggedTicket(null);
      return; // No change
    }

    // Check if the target is "En cours / Assigned" (glpiId = 2) → show user assign modal
    if (Number(targetGlpiId) === 2) {
      const ticket = draggedTicket;
      setDraggedTicket(null);

      // Find current technician from team
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const currentTech = Array.isArray(ticket.team) ? ticket.team.find((m: any) => m && (m.type === 'technician' || m.type === 2)) : null;
      const currentTechId: number | undefined = currentTech?.id ?? currentTech?.users_id ?? undefined;

      // Update ticket status to 2 first
      await updateTicketStatus(ticket.id!, 2);

      // Open assign modal
      setPendingAssign({ ticketId: ticket.id!, currentTechId });
      setSelectedUserId(currentTechId ?? '');
      setAssignModalOpen(true);
      setUsersLoading(true);

      try {
        const allUsers = await userService.getAllUsers();
        setUsers(allUsers.filter(u => u.id && !u.is_deleted));
      } catch {
        setUsers([]);
      } finally {
        setUsersLoading(false);
      }
      return;
    }

    // Check if the target is "Terminé" (Resolved = 5 or Closed = 6)
    if (Number(targetGlpiId) === 5 || Number(targetGlpiId) === 6) {
      setPendingStatusChange({ ticketId: draggedTicket.id, newGlpiId: targetGlpiId });
      setSolutionModalOpen(true);
    } else {
      // Direct update
      await updateTicketStatus(draggedTicket.id, targetGlpiId);
    }
    setDraggedTicket(null);
  };

  const updateTicketStatus = async (ticketId: number, targetGlpiId: number, solution?: string) => {
    try {
      if (solution && (Number(targetGlpiId) === 5 || Number(targetGlpiId) === 6)) {
        await ticketService.closeTicket(ticketId, solution);
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await ticketService.updateTicket(ticketId, { status: { id: targetGlpiId } as any });
      }
      await loadData();
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const submitSolution = async () => {
    if (pendingStatusChange) {
      await updateTicketStatus(pendingStatusChange.ticketId, pendingStatusChange.newGlpiId, solutionText);
      const cout = {
        glpi_id_ticket: pendingStatusChange.ticketId,
        valeur: new_cout,
        valeur_reouverture: 0
      }

      await CoutTicketService.create(cout);
      setSolutionModalOpen(false);
      setSolutionText('');
      setPendingStatusChange(null);
    }
  };

  const cancelSolution = () => {
    setSolutionModalOpen(false);
    setSolutionText('');
    setPendingStatusChange(null);
  };

  // Assign user to ticket (technician, type = 2)
  const submitAssignUser = async () => {
    if (!pendingAssign || selectedUserId === '') return;
    setAssignSaving(true);
    try {
      const { ticketId, currentTechId } = pendingAssign;

      // If there's already a technician assigned, remove it first
      if (currentTechId) {
        try {
          // Fetch current Ticket_User entries to find the exact link id
          const entries = await fetchGLPILegacy<{ id: number; users_id: number; type: number }[]>(
            `/Ticket/${ticketId}/Ticket_User`,
            { method: 'GET' }
          );
          const techEntries = Array.isArray(entries)
            ? entries.filter(e => e.type === 2 || e.type === 1)
            : [];
          for (const entry of techEntries) {
            await fetchGLPILegacy(`/Ticket_User/${entry.id}`, { method: 'DELETE' });
          }
        } catch (err) {
          console.warn('[Kanban] Impossible de supprimer l\'ancienne assignation:', err);
        }
      }

      // Assign new technician
      await fetchGLPILegacy('/Ticket_User', {
        method: 'POST',
        body: JSON.stringify({
          input: {
            tickets_id: ticketId,
            users_id: Number(selectedUserId),
            type: 2 // 1=requester, 2=technician, 3=observer
          }
        })
      });

      await loadData();
    } catch (err) {
      console.error('[Kanban] Erreur lors de l\'assignation:', err);
      alert('Erreur lors de l\'assignation de l\'utilisateur');
    } finally {
      setAssignSaving(false);
      setAssignModalOpen(false);
      setPendingAssign(null);
      setSelectedUserId('');
    }
  };

  const cancelAssign = () => {
    setAssignModalOpen(false);
    setPendingAssign(null);
    setSelectedUserId('');
  };

  const cancelCout = async () => {

    const id_ticket = pendingAssign.ticketId;

    if (id_ticket === null) {
      console.log("ticket null");
    }
    const list_cout = (await CoutTicketService.getAll()).sort((a, b) => {
      return b.id_cout - a.id_cout;
    });

    for (const c of list_cout) {
      if (c.glpi_id_ticket === id_ticket) {
        setPendingAssign(null);
        setAssignModalOpen(false);
        await CoutTicketService.delete(c.id_cout);
        break;
      }
    }

  }

  const Reouverture = async () => {
    const id_ticket = pendingAssign.ticketId;
    if (id_ticket === null) {
      console.log("ticket null");
    }
    const list_cout = (await CoutTicketService.getAll()).sort((a, b) => {
      return b.id_cout - a.id_cout;
    });

    let value = 0;

    for (const c of list_cout) {
      if (c.glpi_id_ticket === id_ticket) {
        value = (pourcentage / 100) * c.valeur;
        break;
      }
    }

    const cout = {
      glpi_id_ticket: id_ticket,
      valeur: 0,
      valeur_reouverture: value
    }

    await CoutTicketService.create(cout);

    setAssignModalOpen(false);
    setPendingAssign(null);

  }

  // Helper to strip HTML from ticket content
  const stripHtml = (html: string) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent || "";
  };

  return (
    <div className="kanban-page">
      <div className="kanban-header">
        <h2>Kanban des Tickets</h2>
      </div>

      {error && <div className="kb-error">{error}</div>}

      {loading ? (
        <div className="kb-loading">Chargement du Kanban...</div>
      ) : (
        <div className="kanban-board">
          {statuts.map((statut, index) => {
            const columnTickets = tickets.filter(t => Number(t.status?.id) === Number(statut.glpiId));
            const isFirstColumn = index === 0;

            return (
              <div
                key={statut.idStatuTicket}
                className="kanban-column"
                style={{ backgroundColor: statut.couleur }}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, statut.glpiId)}
              >
                <div className="column-header" style={{ borderBottom: `3px solid ${statut.couleur}`, color: "black" }}>
                  <h3 style={{ color: "black" }}>{statut.libelle}</h3>
                  <span className="ticket-count">{columnTickets.length}</span>
                </div>

                <div className="column-content">
                  {columnTickets.map(ticket => (
                    <div
                      key={ticket.id}
                      className="ticket-card"
                      draggable
                      onDragStart={() => handleDragStart(ticket)}
                      onClick={() => window.location.href = `/frontoffice/tickets/${ticket.id}`}
                    >
                      <div className="ticket-id">#{ticket.id}</div>
                      <div className="ticket-title">{ticket.name}</div>
                    </div>
                  ))}

                  {isFirstColumn && (
                    <button
                      className="add-ticket-btn"
                      onClick={() => navigate('/frontoffice/ticketform')}
                    >
                      + Ajouter 1 ticket
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ticket Details Modal */}
      {selectedTicket && (
        <div className="kb-modal-backdrop" onClick={() => setSelectedTicket(null)}>
          <div className="kb-modal kb-details-modal" onClick={e => e.stopPropagation()}>
            <div className="kb-modal-header">
              <h3>Détails du Ticket #{selectedTicket.id}</h3>
              <button className="kb-close-btn" onClick={() => setSelectedTicket(null)}>×</button>
            </div>
            <div className="kb-modal-body">
              <p><strong>Titre:</strong> {selectedTicket.name}</p>
              <p><strong>Statut:</strong> {selectedTicket.status?.name || 'N/A'}</p>
              <p><strong>Priorité:</strong> {selectedTicket.priority}</p>
              <p><strong>Date de création:</strong> {selectedTicket.date ? new Date(selectedTicket.date).toLocaleString('fr-FR') : 'N/A'}</p>
              <div className="kb-description">
                <strong>Description:</strong>
                <div style={{ marginTop: '8px', padding: '10px', background: '#f8fafc', borderRadius: '4px' }}>
                  {stripHtml(selectedTicket.content || '')}
                </div>
              </div>
            </div>
            <div className="kb-modal-footer">
              <button className="kb-btn kb-btn-secondary" onClick={() => setSelectedTicket(null)}>Fermer</button>
            </div>
          </div>
        </div>
      )}

      {/* Solution Modal */}
      {solutionModalOpen && (
        <div className="kb-modal-backdrop">
          <div className="kb-modal kb-solution-modal">
            <div className="kb-modal-header">
              <h3>Clôture du ticket</h3>
            </div>
            <div className="kb-modal-body">
              <p style={{ marginBottom: '10px' }}>Veuillez renseigner la solution avant de terminer ce ticket :</p>
              <textarea
                rows={5}
                style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', resize: 'vertical' }}
                value={solutionText}
                onChange={e => setSolutionText(e.target.value)}
                placeholder="Décrivez la solution apportée..."
              />
              <p style={{ marginBottom: '10px' }}>Valeur du nouveau cout:</p>
              <input type="number" name="" id="" value={new_cout}
                onChange={(e) => setNew_cout(parseFloat(e.target.value))} />
            </div>
            <div className="kb-modal-footer">
              <button className="kb-btn kb-btn-secondary" onClick={cancelSolution}>Annuler</button>
              <button className="kb-btn kb-btn-primary" onClick={submitSolution} disabled={!solutionText.trim()}>Valider</button>
            </div>
          </div>
        </div>
      )}

      {/* Assign User Modal */}
      {assignModalOpen && (
        <div className="kb-modal-backdrop animate-fade-in" onClick={cancelAssign}>
          <div className="kb-modal kb-assign-modal glass-effect" onClick={e => e.stopPropagation()}>
            <div className="kb-modal-header">
              <div className="kb-assign-icon grad-indigo-pink">👤</div>
              <div>
                <h3>Assignation du Ticket</h3>
                <p className="kb-assign-subtitle">Ticket #{pendingAssign?.ticketId}</p>
              </div>
              <button className="kb-close-btn" onClick={cancelAssign}>×</button>
            </div>

            <div className="kb-modal-body">
              {usersLoading ? (
                <div className="kb-assign-loading">
                  <div className="spinner" style={{ width: '20px', height: '20px' }}></div>
                  <span>Recherche des techniciens...</span>
                </div>
              ) : (
                <div className="kb-assign-form">
                  <div className="bo-form-group">
                    <label>Sélectionner le technicien</label>
                    <select
                      className="bo-input"
                      value={selectedUserId}
                      onChange={e => setSelectedUserId(e.target.value === '' ? '' : Number(e.target.value))}
                    >
                      <option value="">-- Choisir un utilisateur --</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.firstname || ''} {u.realname || u.username}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedUserId !== '' && (
                    <div className="kb-assign-preview animate-fade-in" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '16px', border: '1px solid rgba(99, 102, 241, 0.1)', marginBottom: '24px' }}>
                      <div className="kb-assign-avatar grad-blue-teal" style={{ width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                        {users.find(u => u.id === Number(selectedUserId))?.firstname?.[0] ?? '?'}
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '15px' }}>
                        {(() => {
                          const u = users.find(u => u.id === Number(selectedUserId));
                          return u ? `${u.firstname ?? ''} ${u.realname ?? u.username}`.trim() : '';
                        })()}
                      </span>
                    </div>
                  )}

                  <div className="bo-form-group" style={{ borderTop: '1px solid var(--bo-glass-border)', paddingTop: '24px' }}>
                    <label>Gestion des Coûts (Réouverture)</label>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <input
                          type="number"
                          className="bo-input"
                          value={pourcentage}
                          onChange={(e) => setPourcentage(parseFloat(e.target.value))}
                          placeholder="0"
                        />
                        <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: 'var(--bo-text-muted)' }}>%</span>
                      </div>
                      <button className="btn-bo-action" onClick={Reouverture} disabled={assignSaving} style={{ padding: '12px 20px', borderRadius: '14px' }}>
                        Réouvrir
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="kb-modal-footer" style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--bo-glass-border)', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <button className="btn-bo-secondary" onClick={cancelAssign} disabled={assignSaving} style={{ flex: 1 }}>
                Fermer
              </button>
              <button className="btn-bo-secondary btn-bo-danger" onClick={cancelCout} disabled={assignSaving} style={{ flex: 1 }}>
                Annuler Coût
              </button>
              <button
                className="btn-bo-primary"
                onClick={submitAssignUser}
                disabled={selectedUserId === '' || assignSaving || usersLoading}
                style={{ flex: '1 0 100%' }}
              >
                {assignSaving ? 'Assignation...' : 'Assigner le Technicien'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
        .kanban-page { padding: 24px; max-width: 1400px; margin: 0 auto; min-height: 80vh; }
        .kanban-header { margin-bottom: 24px; }
        .kb-error { background: #fef2f2; color: #991b1b; padding: 12px; border-radius: 6px; margin-bottom: 16px; border: 1px solid #fecaca; }
        .kb-loading { text-align: center; padding: 40px; color: #64748b; font-style: italic; }
        
        .kanban-board { display: flex; gap: 24px; align-items: flex-start; overflow-x: auto; padding-bottom: 16px; }
        .kanban-column { flex: 1; min-width: 300px; border-radius: 12px; padding: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; display: flex; flex-direction: column; min-height: 400px; }
        
        .column-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-bottom: 8px; }
        .column-header h3 { margin: 0; font-size: 16px; color: #1e293b; font-weight: 600; }
        .ticket-count { background: #e2e8f0; color: #475569; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 600; }
        
        .column-content { display: flex; flex-direction: column; gap: 12px; flex-grow: 1; }
        
        .ticket-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; cursor: grab; box-shadow: 0 1px 3px rgba(0,0,0,0.05); transition: transform 0.1s, box-shadow 0.1s; }
        .ticket-card:active { cursor: grabbing; transform: scale(0.98); }
        .ticket-card:hover { box-shadow: 0 4px 6px rgba(0,0,0,0.05); border-color: #cbd5e1; }
        
        .ticket-id { font-size: 11px; color: #64748b; margin-bottom: 4px; }
        .ticket-title { font-size: 14px; color: #334155; font-weight: 500; }
        
        .add-ticket-btn { background: #ffffff; border: 1px dashed #cbd5e1; color: #64748b; border-radius: 8px; padding: 12px; cursor: pointer; font-weight: 500; transition: all 0.2s; text-align: left; }
        .add-ticket-btn:hover { border-color: #94a3b8; color: #334155; background: #f8fafc; }
        
        .kb-modal-backdrop { 
          position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
          background: rgba(0, 0, 0, 0.4); backdrop-filter: blur(4px); 
          display: flex; justify-content: center; align-items: center; z-index: 1000; 
        }
        .kb-modal { 
          background: var(--bo-surface); border: 1px solid var(--bo-glass-border);
          border-radius: 24px; padding: 32px; box-shadow: var(--bo-shadow-xl); 
          max-width: 500px; width: 95%; position: relative;
        }
        .kb-modal-header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
        .kb-modal-header h3 { margin: 0; font-size: 20px; font-weight: 800; }
        .kb-close-btn { 
          position: absolute; top: 20px; right: 20px; background: none; border: none; 
          font-size: 24px; cursor: pointer; color: var(--bo-text-muted); transition: color 0.2s;
        }
        .kb-close-btn:hover { color: #fff; }
        .kb-assign-icon { 
          width: 48px; height: 48px; border-radius: 14px; 
          display: flex; align-items: center; justify-content: center; font-size: 20px;
        }
        .kb-assign-subtitle { margin: 2px 0 0; font-size: 13px; color: var(--bo-text-muted); }
        .kb-assign-loading { display: flex; align-items: center; gap: 12px; padding: 20px 0; color: var(--bo-text-muted); }
        
        /* Styles déjà présents dans backoffice-global.css ou à ajouter si besoin inline */
        .kb-assign-form .bo-form-group label { display: block; margin-bottom: 8px; font-size: 12px; font-weight: 800; color: var(--bo-text-muted); text-transform: uppercase; }

        @media (max-width: 480px) {
          .kb-modal { padding: 20px; }
          .kb-modal-footer { flex-direction: column; }
        }
        `
      }} />
    </div>
  );
}
