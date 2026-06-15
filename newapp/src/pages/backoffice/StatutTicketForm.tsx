import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DemoStatutTicketService, type StatutTicket } from '../../services/DemoStatutTicketService';
import '../../assets/css/backoffice-global.css';
import '../../assets/css/crud-redesign.css';

export default function StatutTicketForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<StatutTicket>({
    glpiId: 0,
    libelle: '',
    couleur: '#6366f1'
  });

  const isEditMode = Boolean(id && id !== 'new');

  useEffect(() => {
    if (isEditMode) {
      const fetchStatut = async () => {
        setLoading(true);
        try {
          const data = await DemoStatutTicketService.getById(Number(id));
          setFormData(data);
          setError(null);
        } catch (err: unknown) {
          setError(err instanceof Error ? err.message : "Erreur lors du chargement du statut");
        } finally {
          setLoading(false);
        }
      };
      fetchStatut();
    }
  }, [id, isEditMode]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'glpiId' ? Number(value) : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isEditMode) {
        await DemoStatutTicketService.update(Number(id), formData);
      } else {
        await DemoStatutTicketService.create(formData);
      }
      navigate('/backoffice/statut-tickets');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement");
      setLoading(false);
    }
  };

  return (
    <div className="crud-redesign bo-content animate-fade-in">
      <div className="crud-header">
        <h2>{isEditMode ? 'Modifier le Statut' : 'Nouveau Statut'}</h2>
      </div>

      <div className="crud-form-card glass-effect">
        {error && <div className="glass-effect" style={{ padding: '16px', borderRadius: '12px', color: 'var(--bo-accent-red)', marginBottom: '32px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="bo-form-group">
            <label htmlFor="glpiId">ID GLPI (Référence)</label>
            <input
              type="number"
              id="glpiId"
              name="glpiId"
              className="bo-input"
              value={formData.glpiId}
              onChange={handleChange}
              required
              disabled={loading}
              placeholder="Ex: 5"
            />
          </div>

          <div className="bo-form-group">
            <label htmlFor="libelle">Nom du Statut</label>
            <input
              type="text"
              id="libelle"
              name="libelle"
              className="bo-input"
              value={formData.libelle}
              onChange={handleChange}
              required
              disabled={loading}
              placeholder="Ex: En attente"
            />
          </div>

          <div className="bo-form-group">
            <label htmlFor="couleur">Identité Visuelle (Couleur)</label>
            <div className="bo-input-color-wrap">
              <input
                type="color"
                id="couleur"
                name="couleur"
                className="bo-color-picker"
                value={formData.couleur}
                onChange={handleChange}
                disabled={loading}
              />
              <input
                type="text"
                name="couleur"
                className="bo-input"
                style={{ fontFamily: 'monospace' }}
                value={formData.couleur}
                onChange={handleChange}
                disabled={loading}
                pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                placeholder="#6366f1"
              />
            </div>
          </div>

          <div className="bo-form-actions">
            <button type="submit" className="btn-bo-primary" disabled={loading}>
              {loading ? 'Traitement...' : 'Enregistrer le statut'}
            </button>
            <button
              type="button"
              className="btn-bo-secondary"
              onClick={() => navigate('/backoffice/statut-tickets')}
              disabled={loading}
            >
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
