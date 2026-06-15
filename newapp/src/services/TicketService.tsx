import { fetchGLPI, fetchGLPILegacy } from './fetchGLPI';
import { ticketCostService, type TicketCost } from './TicketCostService';
import { CoutTicketService } from './CoutTicketService';

export interface TicketStatus {
    id: number;
    name: string;
}

export interface TicketUser {
    id: number;
    name: string;
}

export interface TicketRequestType {
    id: number;
    name: string;
}

export interface TicketEntity {
    id: number;
    name: string;
    completename: string;
}

export interface LinkedItem {
    id: number;
    tickets_id: number;
    items_id: number;
    itemtype: string;
}

export interface LinkedDocument {
    id: number;
    tickets_id: number;
    documents_id: number;
    alternative_filename?: string;
}

export interface TicketItemInput {
    items_id: number;
    itemtype: string;
}

export interface TicketLog {
    id: number;
    itemtype: string;
    items_id: number;
    date_mod: string;
    users_id: number;
    id_search_option: number;
    old_value: string;
    new_value: string;
}

export interface TicketSolution {
    id: number;
    itemtype: string;
    items_id: number;
    solutiontypes_id: number;
    content: string;
    date_creation: string;
    date_mod: string;
    date_approval: string | null;
    users_id: number;
    users_id_approval: number;
    users_id_editor: number;
    status: number; // 1=None, 2=Waiting, 3=Accepted, 4=Refused
}

export interface Ticket {
    id?: number;
    name: string;
    time_to_resolve?: string | null;
    content: string;
    is_deleted?: boolean;
    urgency?: number;
    impact?: number;
    priority?: number;
    actiontime?: number;
    begin_waiting_date?: string | null;
    waiting_duration?: number;
    close_duration?: number;
    resolution_date?: string | null;
    date_creation?: string;
    date_mod?: string;
    date?: string;
    date_solve?: string | null;
    date_close?: string | null;
    type?: number;
    external_id?: string | null;
    take_into_account_date?: string | null;
    take_into_account_duration?: number;
    sla_waiting_duration?: number;
    ola_waiting_duration?: number;
    ola_ttr_begin_date?: string | null;
    ola_tto_begin_date?: string | null;
    internal_resolution_date?: string | null;
    internal_take_into_account_date?: string | null;
    global_validation?: number;
    status?: TicketStatus | null;
    user_recipient?: TicketUser | null;
    user_editor?: TicketUser | null;
    category?: unknown;
    location?: unknown;
    request_type?: TicketRequestType | null;
    sla_ttr?: unknown;
    sla_tto?: unknown;
    ola_ttr?: unknown;
    ola_tto?: unknown;
    sla_level_ttr?: unknown;
    ola_level_ttr?: unknown;
    entity?: TicketEntity | null;
    costs?: TicketCost[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    team?: any[];
    logs?: TicketLog[];
    itemtype?: string;
    items_id?: number;
    _items?: TicketItemInput[];
    totalCostSqlite?: number;
}

export interface TicketFilters {
    name?: string;
    status?: number | string;
    priority?: number | string;
    is_deleted?: boolean | string;
    limit?: number | string;
    range?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
}

export interface ITicketService {
    getAllTickets(): Promise<Ticket[]>;
    getAll(filters?: TicketFilters): Promise<Ticket[]>;
    getTicketById(id: number): Promise<Ticket>;
    createTicket(ticket: Ticket, linkedItems?: { items_id: number; itemtype: string }[]): Promise<Ticket>;
    updateTicket(id: number, ticket: Partial<Ticket>): Promise<Ticket>;
    deleteTicket(id: number): Promise<void>;
    getLinkedItems(ticketId: number): Promise<LinkedItem[]>;
    getLinkedDocuments(ticketId: number): Promise<LinkedDocument[]>;
    getTicketLogs(ticketId: number): Promise<TicketLog[]>;
    getTicketsByElementId(itemId: number, itemtype: string): Promise<Ticket[]>;
    getSolutions(ticketId: number): Promise<TicketSolution[]>;
}

export class TicketService implements ITicketService {
    async getAllTickets(): Promise<Ticket[]> {
        return this.getAll();
    }

    async getAll(filters?: TicketFilters): Promise<Ticket[]> {
        // Auto-pagination pour récupérer TOUT par défaut si pas de limite/range
        if (filters?.limit === undefined && !filters?.range) {
            const pageSize = 500;
            let allData: Ticket[] = [];
            for (let offset = 0; ; offset += pageSize) {
                const page = await this.getAll({ ...filters, limit: pageSize, range: `${offset}-${offset + pageSize - 1}` });
                if (page.length === 0) break;
                allData = allData.concat(page);
                if (page.length < pageSize) break;
            }
            return allData;
        }

        const queryParams = new URLSearchParams();

        if (filters?.limit !== undefined) {
            queryParams.append('limit', String(filters.limit));
        }

        if (filters?.range) {
            queryParams.append('range', filters.range);
        }

        const url = queryParams.toString()
            ? `/Assistance/Ticket?${queryParams.toString()}`
            : '/Assistance/Ticket';

        console.log("[TicketService] getAll() appelé avec filters:", filters);
        console.log("[TicketService] URL appelée:", url);

        let data = await fetchGLPI<Ticket[]>(url, {
            method: 'GET',
        });

        if (!Array.isArray(data)) {
            data = [];
        }

        if (filters && Object.keys(filters).length > 0) {
            data = data.filter(t => {
                if (filters.name && !t.name?.toLowerCase().includes(String(filters.name).toLowerCase())) return false;
                if (filters.priority && String(t.priority ?? 3) !== String(filters.priority)) return false;

                // Helper to safely get string values for complex fields like status, category, etc.
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const getFieldString = (val: any) => {
                    if (val === null || val === undefined) return '';
                    if (typeof val === 'object') {
                        if ('name' in val) return String(val.name);
                        if ('completename' in val) return String(val.completename);
                        return '';
                    }
                    return String(val);
                };

                if (filters.status && getFieldString(t.status) !== String(filters.status)) return false;
                if (filters.date && (!t.date || !t.date.startsWith(String(filters.date)))) return false;
                if (filters.urgency && String(t.urgency ?? 3) !== String(filters.urgency)) return false;
                if (filters.impact && String(t.impact ?? 3) !== String(filters.impact)) return false;
                if (filters.type && String(t.type ?? 1) !== String(filters.type)) return false;
                if (filters.category && getFieldString(t.category) !== String(filters.category)) return false;
                if (filters.entity && getFieldString(t.entity) !== String(filters.entity)) return false;

                if (filters.user_recipient) {
                    let reqName = '';
                    if (t.user_recipient && typeof t.user_recipient === 'object' && 'name' in t.user_recipient) {
                        reqName = String(t.user_recipient.name);
                    }
                    if (reqName !== String(filters.user_recipient)) return false;
                }

                if (filters.technician) {
                    let techName = '';
                    if (Array.isArray(t.team)) {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const tech = t.team.find((m: any) => m && (m.type === 'technician' || m.type === 2));
                        if (tech && 'name' in tech) techName = String(tech.name);
                    }
                    if (techName !== String(filters.technician)) return false;
                }

                return true;
            });
        }

        console.log("[TicketService] Données filtrées retournées (count):", data.length);
        return data;
    }

    async getTicketById(id: number): Promise<Ticket> {
        const response = await fetchGLPI<Ticket>(`/Assistance/Ticket/${id}`, {
            method: 'GET',
        });

        if (!response || !response.id) {
            throw new Error(`Le ticket #${id} n'existe pas.`);
        }

        const coutSqlite = await CoutTicketService.getAll();
        let cout_total_Sqlite = 0;
        for (const c of coutSqlite) {
            if (c.glpi_id_ticket === id) {
                cout_total_Sqlite += c.valeur;
            }
        }

        try {
            const [detailedCosts, logs] = await Promise.all([
                ticketCostService.getCostsByTicketId(id),
                this.getTicketLogs(id)
            ]);
            response.costs = detailedCosts;
            response.logs = logs;
        } catch (err) {
            console.error(`[TicketService] Impossible d'enrichir les coûts ou les logs pour le ticket ${id}:`, err);
            response.costs = response.costs || [];
            response.logs = response.logs || [];
        }

        response.totalCostSqlite = cout_total_Sqlite;

        return response;
    }

    async createTicket(ticket: Ticket, linkedItems?: { items_id: number; itemtype: string }[]): Promise<Ticket> {
        let targetStatusId: number | undefined;

        // Check if ticket is being created with status 5 (resolved) or 6 (closed)
        const ticketStatusId = typeof ticket.status === 'object' && ticket.status !== null ? ticket.status.id : ticket.status;
        if (ticketStatusId === 5 || ticketStatusId === 6) {
            targetStatusId = ticketStatusId as number;
            // Temporarily set to 1 (New) to allow item linking
            ticket = { ...ticket, status: { id: 1, name: '' } as TicketStatus };
        }

        const createdTicket = await fetchGLPI<Ticket>('/Assistance/Ticket', {
            method: 'POST',
            body: JSON.stringify(ticket)
        });

        if (createdTicket && createdTicket.id) {
            let itemsToLink: { items_id: number; itemtype: string }[] | undefined;

            if (ticket._items && ticket._items.length > 0) {
                itemsToLink = ticket._items.map(item => ({
                    items_id: item.items_id,
                    itemtype: item.itemtype
                }));
                console.log(`[TicketService] Utilisation de _items (${itemsToLink.length} élément(s)) pour la liaison`);
            } else if (linkedItems && linkedItems.length > 0) {
                itemsToLink = linkedItems;
                console.log(`[TicketService] Utilisation de linkedItems (${itemsToLink.length} élément(s)) pour la liaison`);
            }

            if (itemsToLink && itemsToLink.length > 0) {
                // Deduplicate and filter out the item already linked during ticket creation
                const uniqueItemsToLink = [];
                const seen = new Set<string>();

                for (const item of itemsToLink) {
                    const key = `${item.itemtype}-${item.items_id}`;

                    if (!seen.has(key)) {
                        seen.add(key);
                        uniqueItemsToLink.push(item);
                    }
                }

                for (const item of uniqueItemsToLink) {
                    try {
                        let type_item = item.itemtype.charAt(0).toUpperCase() + item.itemtype.slice(1);

                        if (item.itemtype.toLocaleLowerCase() === "socket") {
                            type_item = "Glpi\\Socket";
                        }

                        await fetchGLPILegacy('/Item_Ticket', {
                            method: 'POST',
                            body: JSON.stringify({
                                input: {
                                    tickets_id: createdTicket.id,
                                    items_id: item.items_id,
                                    itemtype: type_item
                                }
                            })
                        });
                        console.log(`[TicketService] Liaison créée: Ticket #${createdTicket.id} → ${item.itemtype} #${item.items_id}`);
                    } catch (err) {
                        console.error(`[TicketService] Échec de liaison de l'item ${item.items_id} (${item.itemtype}) au ticket ${createdTicket.id}:`, err);
                    }
                }
            } else {
                console.log(`[TicketService] Aucun item à lier pour le ticket #${createdTicket.id}`);
            }

            // Restore the original status (5 or 6) if it was overridden
            if (targetStatusId) {
                try {
                    console.log(`[TicketService] Mise à jour du statut final du ticket #${createdTicket.id} vers ${targetStatusId}`);
                    const currentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');

                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const updatePayload: any = {
                        status: targetStatusId
                    };

                    // Add resolution/close dates if necessary
                    if (targetStatusId === 5 || targetStatusId === 6) {
                        updatePayload.date_solve = currentDate;
                    }
                    if (targetStatusId === 6) {
                        updatePayload.date_close = currentDate;
                    }

                    await fetchGLPILegacy(`/Ticket/${createdTicket.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({
                            input: updatePayload
                        })
                    });
                } catch (err) {
                    console.error(`[TicketService] Échec de la mise à jour du statut du ticket ${createdTicket.id}:`, err);
                }
            }
        }

        return createdTicket;
    }

    async updateTicket(id: number, ticket: Partial<Ticket>): Promise<Ticket> {
        return fetchGLPI<Ticket>(`/Assistance/Ticket/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(ticket)
        });
    }

    async deleteTicket(id: number): Promise<void> {
        return fetchGLPI<void>(`/Assistance/Ticket/${id}`, {
            method: 'DELETE',
        });
    }

    async getLinkedItems(ticketId: number): Promise<LinkedItem[]> {
        try {
            return await fetchGLPILegacy<LinkedItem[]>(`/Ticket/${ticketId}/Item_Ticket`, {
                method: 'GET'
            });
        } catch (err) {
            console.error(`Erreur lors de la récupération des matériels liés pour le ticket ${ticketId}`, err);
            return [];
        }
    }

    async getLinkedDocuments(ticketId: number): Promise<LinkedDocument[]> {
        try {
            return await fetchGLPILegacy<LinkedDocument[]>(`/Ticket/${ticketId}/Document_Item`, {
                method: 'GET'
            });
        } catch (err) {
            console.error(`Erreur lors de la récupération des documents liés pour le ticket ${ticketId}`, err);
            return [];
        }
    }

    async getTicketLogs(ticketId: number): Promise<TicketLog[]> {
        try {
            const logs = await fetchGLPILegacy<TicketLog[]>(`/Ticket/${ticketId}/Log`, {
                method: 'GET'
            });
            return Array.isArray(logs) ? logs : [];
        } catch (err) {
            console.error(`Erreur lors de la récupération de l'historique (Log) pour le ticket ${ticketId}`, err);
            return [];
        }
    }

    /**
 * Récupère tous les tickets liés à un élément spécifique (Computer, Monitor, Printer, etc.)
 * @param itemId - L'ID de l'élément (ex: 123)
 * @param itemtype - Le type de l'élément (ex: 'Computer', 'Monitor', 'Printer')
 * @returns Promise<Ticket[]> - Liste des tickets liés à cet élément
 */
    async getTicketsByElementId(itemId: number, itemtype: string): Promise<Ticket[]> {
        try {
            // Normaliser le type (première lettre en majuscule)
            let normalizedType = itemtype.charAt(0).toUpperCase() + itemtype.slice(1).toLowerCase();

            if (itemtype.toLowerCase() === "socket") {
                normalizedType = "Glpi\\Socket";
            }

            // Récupérer d'abord tous les liens Item_Ticket
            const allLinks = await fetchGLPILegacy<LinkedItem[]>('/Item_Ticket', {
                method: 'GET'
            });

            if (!Array.isArray(allLinks) || allLinks.length === 0) {
                return [];
            }

            // Filtrer les liens correspondant à l'item recherché
            const filteredLinks = allLinks.filter(link =>
                link.items_id === itemId &&
                link.itemtype &&
                link.itemtype.toLowerCase() === normalizedType.toLowerCase()
            );

            if (filteredLinks.length === 0) {
                return [];
            }

            // Extraire les IDs des tickets uniques
            const ticketIds = [...new Set(filteredLinks.map(link => link.tickets_id))];

            if (ticketIds.length === 0) {
                return [];
            }

            // Récupérer les détails de chaque ticket
            const tickets: Ticket[] = [];
            for (const ticketId of ticketIds) {
                try {
                    const ticket = await this.getTicketById(ticketId);
                    tickets.push(ticket);
                } catch (err) {
                    console.error(`[TicketService] Erreur lors de la récupération du ticket #${ticketId}:`, err);
                }
            }

            // Trier les tickets par date de création (plus récent en premier)
            tickets.sort((a, b) => {
                const dateA = a.date ? new Date(a.date).getTime() : 0;
                const dateB = b.date ? new Date(b.date).getTime() : 0;
                return dateB - dateA;
            });

            return tickets;
        } catch (err) {
            console.error(`[TicketService] Erreur lors de la récupération des tickets pour l'élément ${itemtype}#${itemId}:`, err);
            return [];
        }
    }

    /**
     * Version alternative qui prend directement un objet LinkedItem
     * @param linkedItem - L'objet LinkedItem contenant items_id et itemtype
     * @returns Promise<Ticket[]> - Liste des tickets liés
     */
    async getTicketsByLinkedItem(linkedItem: LinkedItem): Promise<Ticket[]> {
        return this.getTicketsByElementId(linkedItem.items_id, linkedItem.itemtype);
    }

    async getCalculatedTicketCost(ticketId: number): Promise<number> {
        const costs = await ticketCostService.getCostsByTicketId(ticketId);

        return costs.reduce((total, entry) => {
            const hourlyCost = (entry.duration / 3600) * entry.cost_time;
            return total + hourlyCost + entry.cost_fixed;
        }, 0);
    }

    /**
     * Récupère toutes les solutions liées à un ticket.
     * @param ticketId - L'ID du ticket
     * @returns Promise<TicketSolution[]> - Liste des solutions
     */
    async getSolutions(ticketId: number): Promise<TicketSolution[]> {
        try {
            const solutions = await fetchGLPILegacy<TicketSolution[]>(`/Ticket/${ticketId}/ITILSolution`, {
                method: 'GET'
            });
            return Array.isArray(solutions) ? solutions : [];
        } catch (err) {
            console.error(`[TicketService] Erreur lors de la récupération des solutions pour le ticket ${ticketId}:`, err);
            return [];
        }
    }

    async closeTicket(ticketId: number, solution?: string): Promise<Ticket> {
        const currentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');

        // await this.updateTicket(ticketId, {
        //     status: { id: 5, name: 'Résolu' } as TicketStatus,
        //     date_solve: currentDate
        // });

        if (solution) {
            // Mécanisme 1 - Option A : Création de la solution avec statut 3 (Accepté)
            // GLPI bascule alors automatiquement et instantanément le ticket au statut Clos (6)
            await fetchGLPILegacy('/ITILSolution/', {
                method: 'POST',
                body: JSON.stringify({
                    input: {
                        itemtype: "Ticket",
                        items_id: ticketId,
                        content: solution,
                        solutiontypes_id: 1,
                        status: 3 // 3 = Accepté
                    }
                })
            });
        }
        // Mécanisme 1 - Option B : Clôture directe (status 6) avec acceptation forcée
        await fetchGLPILegacy(`/Ticket/${ticketId}`, {
            method: 'PUT',
            body: JSON.stringify({
                input: {
                    status: 6, // Clos
                    _accepted: true,
                    date_solve: currentDate,
                    date_close: currentDate
                }
            })
        });


        // Renvoie le ticket avec son statut final mis à jour depuis le serveur
        return this.getTicketById(ticketId);
    }
}

export const ticketService = new TicketService();