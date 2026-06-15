import { fetchSqlite } from './fetchSqlite';

export interface CoutTicket {
  id_cout?: number;
  glpi_id_ticket: number;
  valeur: number;
  valeur_reouverture: number;
}

export const CoutTicketService = {
  getAll: async (): Promise<CoutTicket[]> => {
    try {

      const res = await fetchSqlite<CoutTicket[]>('/api/cout-ticket');

      return res;
    } catch (error) {
      console.error('Error fetching statut tickets:', error);
      throw error;
    }
  },

  getById: async (id: number): Promise<CoutTicket> => {
    try {
      return await fetchSqlite<CoutTicket>(`/api/cout-ticket/${id}`);
    } catch (error) {
      console.error(`Error fetching statut ticket with id ${id}:`, error);
      throw error;
    }
  },

  create: async (CoutTicket: CoutTicket): Promise<CoutTicket> => {
    try {
      return await fetchSqlite<CoutTicket>('/api/cout-ticket', {
        method: 'POST',
        body: JSON.stringify(CoutTicket),
      });
    } catch (error) {
      console.error('Error creating statut ticket:', error);
      throw error;
    }
  },

  update: async (id: number, CoutTicket: CoutTicket): Promise<CoutTicket> => {
    try {
      return await fetchSqlite<CoutTicket>(`/api/cout-ticket/${id}`, {
        method: 'PUT',
        body: JSON.stringify(CoutTicket),
      });
    } catch (error) {
      console.error(`Error updating statut ticket with id ${id}:`, error);
      throw error;
    }
  },

  delete: async (id: number): Promise<void> => {
    try {
      await fetchSqlite<void>(`/api/cout-ticket/${id}`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error(`Error deleting statut ticket with id ${id}:`, error);
      throw error;
    }
  }
};
