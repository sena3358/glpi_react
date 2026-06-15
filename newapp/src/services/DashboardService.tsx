import { ticketService, type Ticket, type LinkedItem } from './TicketService';
import { elementService, type Element } from './IElementService';
import { CoutTicketService, type CoutTicket } from './CoutTicketService';

export interface DashboardStats {
    inventory: {
        statusDistribution: Record<string, number>;
        topOffenders: { name: string; count: number; type: string }[];
        allOffenders: { name: string; count: number; type: string; totalCost: number }[];
        warrantyExpirations: { in30Days: number; in60Days: number; in90Days: number };
        geographicDistribution: Record<string, number>;
        averageAgeMonths: number;
        typeDistribution: Record<string, number>;
    };
    helpdesk: {
        volumeByStatus: Record<string, number>;
        volumeByType: Record<string, number>;
        criticalityMatrix: Record<string, number>;
        technicianLoad: Record<string, number>;
        slaCompliance: { onTime: number; overdue: number; complianceRate: number };
        flowTrends: { createdLast30Days: number; closedLast30Days: number };
        itilCategories: Record<string, number>;
        totalCost: number;
        costByStatus: Record<string, number>;
        costByType: Record<string, number>;
        urgencyDistribution: Array<{ id: number; label: string; count: number }>;
        impactDistribution: Array<{ id: number; label: string; count: number }>;
        priorityDistribution: Array<{ id: number; label: string; count: number }>;
    };
}

export class DashboardService {
    async getDashboardData(startDate?: string, endDate?: string): Promise<DashboardStats> {
        const [allTickets, allElements] = await Promise.all([
            this.fetchAllTickets(),
            this.fetchAllElements()
        ]);

        // Application du filtrage par plage de dates sur les tickets
        const filteredTickets = this.filterTicketsByDate(allTickets, startDate, endDate);

        // Récupération des coûts et matériels liés uniquement pour les tickets concernés
        const { costMap, ticketItemsMap } = await this.getEnrichedTicketData(filteredTickets);

        const coutSqlite = await CoutTicketService.getAll();

        // Filtrer les éléments pour ne garder que ceux qui sont liés aux tickets filtrés
        const filteredElements = this.filterElementsByTickets(allElements, filteredTickets, ticketItemsMap, startDate, endDate);

        return {
            inventory: this.calculateInventoryStats(filteredElements, filteredTickets, ticketItemsMap, costMap, coutSqlite),
            helpdesk: this.calculateHelpdeskStats(filteredTickets, costMap)
        };
    }

    private async fetchAllTickets(): Promise<Ticket[]> {
        const pageSize = 500;
        const allTickets: Ticket[] = [];
        const seenTicketIds = new Set<number>();

        for (let offset = 0; ; offset += pageSize) {
            const page = await ticketService.getAll({
                limit: pageSize,
                range: `${offset}-${offset + pageSize - 1}`
            });

            if (!Array.isArray(page) || page.length === 0) {
                break;
            }

            for (const ticket of page) {
                if (ticket.id && !seenTicketIds.has(ticket.id)) {
                    seenTicketIds.add(ticket.id);
                    allTickets.push(ticket);
                } else if (!ticket.id) {
                    allTickets.push(ticket);
                }
            }

            if (page.length < pageSize) {
                break;
            }
        }

        return allTickets;
    }

    private async fetchAllElements(): Promise<Element[]> {
        const pageSize = 500;
        const allElements: Element[] = [];
        const seenElementKeys = new Set<string>();

        for (let offset = 0; ; offset += pageSize) {
            const page = await elementService.getAll({
                limit: pageSize,
                range: `${offset}-${offset + pageSize - 1}`
            });

            if (!Array.isArray(page) || page.length === 0) {
                break;
            }

            for (const element of page) {
                const key = `${element.itemtype}_${element.id ?? element.name}`;

                if (!seenElementKeys.has(key)) {
                    seenElementKeys.add(key);
                    allElements.push(element);
                }
            }

            if (page.length < pageSize) {
                break;
            }
        }

        return allElements;
    }

    private filterTicketsByDate(tickets: Ticket[], startDate?: string, endDate?: string): Ticket[] {
        if (!startDate && !endDate) return [...tickets];

        const start = startDate ? new Date(startDate) : null;
        const end = endDate ? new Date(endDate) : null;

        if (end) end.setHours(23, 59, 59, 999);

        return tickets.filter(ticket => {
            if (!ticket.date) return false;
            const ticketDate = new Date(ticket.date);

            if (start && ticketDate < start) return false;
            if (end && ticketDate > end) return false;

            return true;
        });
    }

    private async getEnrichedTicketData(tickets: Ticket[]): Promise<{
        costMap: Map<number, number>;
        ticketItemsMap: Map<number, LinkedItem[]>;
    }> {
        const enrichedTicketData = await Promise.all(
            tickets.map(async (ticket) => {
                if (!ticket.id) return { id: null, cost: 0, items: [] as LinkedItem[] };

                const [cost, items] = await Promise.all([
                    ticketService.getCalculatedTicketCost(ticket.id),
                    ticketService.getLinkedItems(ticket.id)
                ]);

                return { id: ticket.id, cost, items };
            })
        );

        const costMap = new Map<number, number>();
        const ticketItemsMap = new Map<number, LinkedItem[]>();

        enrichedTicketData.forEach(item => {
            if (item.id !== null) {
                costMap.set(item.id, item.cost);
                ticketItemsMap.set(item.id, item.items);
            }
        });

        return { costMap, ticketItemsMap };
    }

    private filterElementsByTickets(
        allElements: Element[],
        tickets: Ticket[],
        ticketItemsMap: Map<number, LinkedItem[]>,
        startDate?: string,
        endDate?: string
    ): Element[] {
        // Si aucun filtre de date, retourner tous les éléments
        if (!startDate && !endDate) return [...allElements];

        // Récupérer les IDs des éléments liés aux tickets filtrés
        const linkedElementKeys = new Set<string>();

        tickets.forEach(ticket => {
            if (ticket.id) {
                const linkedItems = ticketItemsMap.get(ticket.id) || [];
                linkedItems.forEach(linkedItem => {
                    const key = `${linkedItem.itemtype}_${linkedItem.items_id}`;
                    linkedElementKeys.add(key);
                });
            }
        });

        // Filtrer les éléments
        return allElements.filter(el => {
            const key = `${el.itemtype}_${el.id}`;
            return linkedElementKeys.has(key);
        });
    }

    private calculateInventoryStats(
        elements: Element[],
        tickets: Ticket[],
        ticketItemsMap: Map<number, LinkedItem[]>,
        costMap: Map<number, number>,
        coutSqlite: CoutTicket[]
    ) {
        const statusDistribution: Record<string, number> = {};
        const geographicDistribution: Record<string, number> = {};
        const typeDistribution: Record<string, number> = {};
        const offendersCount: Record<string, { count: number; type: string; totalCost: number; coutsup: number, coutreouverture: number }> = {};
        let totalAgeMonths = 0;
        let validAgeCount = 0;

        const now = new Date();
        const warrantyExpirations = { in30Days: 0, in60Days: 0, in90Days: 0 };

        // Parcourir les éléments filtrés
        elements.forEach(el => {
            const typeName = el.itemtype || 'Inconnu';
            typeDistribution[typeName] = (typeDistribution[typeName] || 0) + 1;

            const statusName = this.extractName(el.status) || 'Non défini';
            statusDistribution[statusName] = (statusDistribution[statusName] || 0) + 1;

            const locationName = this.extractName(el.location) || 'Sans localisation';
            geographicDistribution[locationName] = (geographicDistribution[locationName] || 0) + 1;

            // Calcul de l'âge
            if (el.date_creation) {
                const creationDate = new Date(el.date_creation);
                const ageMonths = (now.getTime() - creationDate.getTime()) / (1000 * 60 * 60 * 24 * 30.44); // Mois plus précis
                totalAgeMonths += ageMonths;
                validAgeCount++;
            }

            // Calcul des garanties
            if (el.warranty_date) {
                const warrantyDate = new Date(el.warranty_date as string);
                const diffDays = Math.ceil((warrantyDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

                if (diffDays >= 0 && diffDays <= 30) warrantyExpirations.in30Days++;
                else if (diffDays > 30 && diffDays <= 60) warrantyExpirations.in60Days++;
                else if (diffDays > 60 && diffDays <= 90) warrantyExpirations.in90Days++;
            }
        });

        // Calculer les Offenders
        tickets.forEach(ticket => {
            if (ticket.id) {
                const linkedItems = ticketItemsMap.get(ticket.id) || [];
                const ticketCost = costMap.get(ticket.id) || 0;

                linkedItems.forEach(linkedItem => {
                    const el = elements.find(e =>
                        e.id === linkedItem.items_id &&
                        e.itemtype.toLowerCase() === linkedItem.itemtype.toLowerCase()
                    );

                    if (el) {
                        if (!offendersCount[el.itemtype]) {
                            offendersCount[el.itemtype] = { count: 0, type: el.itemtype, totalCost: 0, coutsup: 0, coutreouverture: 0 };
                        }
                        for (const c of coutSqlite) {
                            if (c.glpi_id_ticket === ticket.id) {
                                offendersCount[el.itemtype].coutsup += (c.valeur / linkedItems.length);
                                offendersCount[el.itemtype].coutreouverture += (c.valeur_reouverture / linkedItems.length);
                            }
                        }
                        offendersCount[el.itemtype].count++;
                        offendersCount[el.itemtype].totalCost += (ticketCost / linkedItems.length);
                    }
                });
            }
        });

        // Trier les offenders par nombre de pannes
        const allOffenders = Object.entries(offendersCount)
            .map(([name, info]) => ({
                name,
                count: info.count,
                type: info.type,
                totalCost: Math.round(info.totalCost * 100) / 100,
                coutsup: Math.round(info.coutsup * 100) / 100,
                coutreouverture: Math.round(info.coutreouverture * 100) / 100,
            }))
            .sort((a, b) => b.count - a.count);



        const topOffenders = allOffenders.slice(0, 6);

        return {
            statusDistribution,
            topOffenders,
            allOffenders,
            warrantyExpirations,
            geographicDistribution,
            typeDistribution,
            averageAgeMonths: validAgeCount > 0 ? Math.round(totalAgeMonths / validAgeCount) : 0
        };
    }

    private calculateHelpdeskStats(tickets: Ticket[], costMap: Map<number, number>) {
        const volumeByStatus: Record<string, number> = {};
        const volumeByType: Record<string, number> = {};
        const criticalityMatrix: Record<string, number> = {};
        const technicianLoad: Record<string, number> = {};
        const itilCategories: Record<string, number> = {};
        const costByStatus: Record<string, number> = {};
        const costByType: Record<string, number> = {};

        const urgencyMap: Map<number, number> = new Map();
        const impactMap: Map<number, number> = new Map();
        const priorityMap: Map<number, number> = new Map();

        let totalCost = 0;
        let onTime = 0;
        let overdue = 0;
        let createdLast30Days = 0;
        let closedLast30Days = 0;

        const now = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(now.getDate() - 30);

        tickets.forEach(ticket => {
            // Statut
            const statusLabel = this.getStatusLabel(ticket.status);
            volumeByStatus[statusLabel] = (volumeByStatus[statusLabel] || 0) + 1;

            // Coûts
            const ticketCost = ticket.id ? (costMap.get(ticket.id) || 0) : 0;
            totalCost += ticketCost;
            costByStatus[statusLabel] = (costByStatus[statusLabel] || 0) + ticketCost;

            // Type
            const typeLabel = ticket.type === 1 ? 'Incident' : (ticket.type === 2 ? 'Demande' : 'Inconnu');
            volumeByType[typeLabel] = (volumeByType[typeLabel] || 0) + 1;
            costByType[typeLabel] = (costByType[typeLabel] || 0) + ticketCost;

            // Criticité
            const priorityLabel = `Priorité ${ticket.priority || 'Non définie'}`;
            criticalityMatrix[priorityLabel] = (criticalityMatrix[priorityLabel] || 0) + 1;

            // Catégories ITIL
            const categoryName = this.extractName(ticket.category) || 'Sans catégorie';
            itilCategories[categoryName] = (itilCategories[categoryName] || 0) + 1;

            // Equipe attribuer a un ticket
            const team_membre = ticket.team;

            // Charge techniciens
            for (const member of team_membre) {
                const techName = member.name || 'Non assigné';
                technicianLoad[techName] = (technicianLoad[techName] || 0) + 1;
            }


            // Distributions
            if (ticket.urgency && ticket.urgency > 0) {
                urgencyMap.set(ticket.urgency, (urgencyMap.get(ticket.urgency) || 0) + 1);
            }
            if (ticket.impact && ticket.impact > 0) {
                impactMap.set(ticket.impact, (impactMap.get(ticket.impact) || 0) + 1);
            }
            if (ticket.priority && ticket.priority > 0) {
                priorityMap.set(ticket.priority, (priorityMap.get(ticket.priority) || 0) + 1);
            }

            // Flux
            if (ticket.date) {
                const creationDate = new Date(ticket.date);
                if (creationDate >= thirtyDaysAgo) createdLast30Days++;
            }
            if (ticket.date_close) {
                const closeDate = new Date(ticket.date_close);
                if (closeDate >= thirtyDaysAgo) closedLast30Days++;
            }

            // SLA
            if (ticket.time_to_resolve) {
                const ttrDate = new Date(ticket.time_to_resolve as string);
                const solveDate = ticket.date_solve ? new Date(ticket.date_solve) : now;

                if (solveDate > ttrDate) {
                    overdue++;
                } else if (ticket.date_solve) {
                    onTime++;
                }
            }
        });



        // Conversion des distributions
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const urgencyDistribution = Array.from(urgencyMap.entries())
            .map(([id, count]) => ({ id, label: this.getUrgencyLabel(id), count }))
            .sort((a, b) => a.id - b.id);

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const impactDistribution = Array.from(impactMap.entries())
            .map(([id, count]) => ({ id, label: this.getImpactLabel(id), count }))
            .sort((a, b) => a.id - b.id);

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const priorityDistribution = Array.from(priorityMap.entries())
            .map(([id, count]) => ({ id, label: this.getPriorityLabel(id), count }))
            .sort((a, b) => a.id - b.id);

        const totalSLA = onTime + overdue;
        const complianceRate = totalSLA > 0 ? Math.round((onTime / totalSLA) * 100) : 0;

        // Arrondir les coûts
        Object.keys(costByStatus).forEach(key => {
            costByStatus[key] = Math.round(costByStatus[key] * 100) / 100;
        });

        return {
            volumeByStatus,
            volumeByType,
            criticalityMatrix,
            technicianLoad,
            slaCompliance: {
                onTime,
                overdue,
                complianceRate
            },
            flowTrends: { createdLast30Days, closedLast30Days },
            itilCategories,
            totalCost: Math.round(totalCost * 100) / 100,
            costByStatus,
            costByType,
            urgencyDistribution,
            impactDistribution,
            priorityDistribution
        };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private getStatusLabel(status: any): string {
        const statusVal = typeof status === 'object' ? status?.id : status;
        const statusMap: Record<number, string> = {
            1: 'Nouveau',
            2: 'En cours',
            3: 'Planifié',
            4: 'En attente',
            5: 'Résolu',
            6: 'Clos'
        };
        return statusMap[statusVal] || 'Inconnu';
    }

    private getUrgencyLabel(urgencyId: number): string {
        const urgencyMap: Record<number, string> = {
            1: 'Très faible',
            2: 'Faible',
            3: 'Moyenne',
            4: 'Forte',
            5: 'Très forte'
        };
        return urgencyMap[urgencyId] || `Urgence ${urgencyId}`;
    }

    private getImpactLabel(impactId: number): string {
        const impactMap: Record<number, string> = {
            1: 'Très faible',
            2: 'Faible',
            3: 'Moyen',
            4: 'Fort',
            5: 'Très fort'
        };
        return impactMap[impactId] || `Impact ${impactId}`;
    }

    private getPriorityLabel(priorityId: number): string {
        const priorityMap: Record<number, string> = {
            1: 'Très basse',
            2: 'Basse',
            3: 'Moyenne',
            4: 'Haute',
            5: 'Très haute',
            6: 'Critique'
        };
        return priorityMap[priorityId] || `Priorité ${priorityId}`;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private extractName(field: any): string | null {
        if (!field) return null;
        if (typeof field === 'string') return field;
        if (typeof field === 'object' && field.name) return field.name;
        return null;
    }
}

export const dashboardService = new DashboardService();