import { fetchGLPI } from './fetchGLPI';

export interface TicketCost {
    id?: number;
    tickets_id: number;
    duration: number;
    cost_time: number;
    cost_fixed: number;
    name?: string;
    [key: string]: unknown;
}

export interface ITicketCostService {
    createTicketCost(ticketId: number, cost: TicketCost): Promise<TicketCost>;
    getCostsByTicketId(ticketId: number): Promise<TicketCost[]>; // 🔥 Ajouté à l'interface
}

export class TicketCostService implements ITicketCostService {
    async createTicketCost(ticketId: number, cost: TicketCost): Promise<TicketCost> {
        return fetchGLPI<TicketCost>(`/Assistance/Ticket/${ticketId}/Cost`, {
            method: 'POST',
            body: JSON.stringify(cost)
        });
    }

    /**
     * 🔥 Récupère la liste complète et détaillée de tous les coûts associés à un ticket
     */
    async getCostsByTicketId(ticketId: number): Promise<TicketCost[]> {
        try {
            const costs = await fetchGLPI<TicketCost[]>(`/Assistance/Ticket/${ticketId}/Cost`, {
                method: 'GET'
            });
            return Array.isArray(costs) ? costs : [];
        } catch (err) {
            console.error(`[TicketCostService] Échec de récupération des coûts pour le ticket ${ticketId}:`, err);
            return [];
        }
    }
}

export const ticketCostService = new TicketCostService();