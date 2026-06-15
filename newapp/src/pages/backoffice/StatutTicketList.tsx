import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DemoStatutTicketService, type StatutTicket } from '../../services/DemoStatutTicketService';
import '../../assets/css/backoffice-global.css';
import '../../assets/css/crud-redesign.css';

export default function StatutTicketList() {
  const [statuts, setStatuts] = useState<StatutTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchStatuts = async () => {
    setLoading(true);
    try {
      const data = await DemoStatutTicketService.getAll();
      setStatuts(data);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors du chargement des statuts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatuts();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce statut ?")) {
      try {
        await DemoStatutTicketService.delete(id);
        fetchStatuts();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Erreur lors de la suppression");
      }
    }
  };

  return (
    <div className="crud-redesign bo-content animate-fade-in">
      <div className="crud-header">
        <h2>Gestion des Statuts</h2>
        <button className="btn-bo-primary animate-fade-in" onClick={() => navigate('/backoffice/statut-tickets/new')}>
          + Nouveau Statut
        </button>
      </div>

      {error && <div className="glass-effect" style={{ padding: '16px', borderRadius: '12px', color: 'var(--bo-accent-red)', marginBottom: '24px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>{error}</div>}

      <div className="crud-table-wrap glass-effect">
        <table className="crud-table">
          <thead>
            <tr>
              <th>ID GLPI</th>
              <th>Libellé</th>
              <th>Couleur</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '60px', color: 'var(--bo-text-muted)' }}>Chargement en cours...</td></tr>
            )}
            {!loading && statuts.length === 0 && (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '60px', color: 'var(--bo-text-muted)' }}>Aucun statut configuré.</td></tr>
            )}
            {!loading && statuts.map(statut => (
              <tr key={statut.idStatuTicket}>
                <td><span className="bo-badge">#{statut.glpiId}</span></td>
                <td><strong style={{ fontSize: '15px' }}>{statut.libelle}</strong></td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{
                      display: 'inline-block',
                      width: '12px',
                      height: '12px',
                      backgroundColor: statut.couleur,
                      borderRadius: '50%',
                      boxShadow: `0 0 10px ${statut.couleur}66`
                    }}></span>
                    <span style={{ fontSize: '12px', color: 'var(--bo-text-muted)', fontFamily: 'monospace' }}>{statut.couleur}</span>
                  </div>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    className="btn-bo-action"
                    style={{ marginRight: '8px' }}
                    onClick={() => navigate(`/backoffice/statut-tickets/${statut.idStatuTicket}`)}
                  >
                    Modifier
                  </button>
                  <button
                    className="btn-bo-action btn-bo-danger"
                    onClick={() => statut.idStatuTicket && handleDelete(statut.idStatuTicket)}
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
