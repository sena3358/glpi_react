import { fetchSqlite } from './fetchSqlite';

export interface StatutTicket {
  idStatuTicket?: number;
  glpiId: number;
  libelle: string;
  couleur: string;
}

export const DemoStatutTicketService = {
  getAll: async (): Promise<StatutTicket[]> => {
    try {

      const res = await fetchSqlite<StatutTicket[]>('/api/statut-tickets');
      const resTrie = [...res].sort((a: StatutTicket, b: StatutTicket) => {
        return a.glpiId - b.glpiId; // Tri croissant
      });
      return resTrie;
    } catch (error) {
      console.error('Error fetching statut tickets:', error);
      throw error;
    }
  },

  getById: async (id: number): Promise<StatutTicket> => {
    try {
      return await fetchSqlite<StatutTicket>(`/api/statut-tickets/${id}`);
    } catch (error) {
      console.error(`Error fetching statut ticket with id ${id}:`, error);
      throw error;
    }
  },

  create: async (statutTicket: StatutTicket): Promise<StatutTicket> => {
    try {
      return await fetchSqlite<StatutTicket>('/api/statut-tickets', {
        method: 'POST',
        body: JSON.stringify(statutTicket),
      });
    } catch (error) {
      console.error('Error creating statut ticket:', error);
      throw error;
    }
  },

  update: async (id: number, statutTicket: StatutTicket): Promise<StatutTicket> => {
    try {
      return await fetchSqlite<StatutTicket>(`/api/statut-tickets/${id}`, {
        method: 'PUT',
        body: JSON.stringify(statutTicket),
      });
    } catch (error) {
      console.error(`Error updating statut ticket with id ${id}:`, error);
      throw error;
    }
  },

  delete: async (id: number): Promise<void> => {
    try {
      await fetchSqlite<void>(`/api/statut-tickets/${id}`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error(`Error deleting statut ticket with id ${id}:`, error);
      throw error;
    }
  }
};
