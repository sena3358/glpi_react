import { fetchGLPILegacy } from './fetchGLPI';

export interface SLA {
    id?: number;
    name: string;
    comment?: string;
    [key: string]: unknown;
}

export interface SLAFilters {
    name?: string;
    [key: string]: unknown;
}

export interface ISLAService {
    getAllSLAs(): Promise<SLA[]>;
    getAll(filters?: SLAFilters): Promise<SLA[]>;
    getSLAById(id: number): Promise<SLA>;
    createSLA(sla: SLA): Promise<SLA>;
    updateSLA(id: number, sla: Partial<SLA>): Promise<SLA>;
    deleteSLA(id: number): Promise<void>;
}

export class SLAService implements ISLAService {
    async getAllSLAs(): Promise<SLA[]> {
        return this.getAll();
    }

    async getAll(filters?: SLAFilters): Promise<SLA[]> {
        // GLPI API : Les SLA sont à la racine (/Sla) et non dans /Dropdowns/Sla
        let url = '/Sla';
        if (filters) {
            const params = new URLSearchParams();
            Object.entries(filters).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    params.append(key, String(val));
                }
            });
            const queryString = params.toString();
            if (queryString) {
                url += `?${queryString}`;
            }
        }

        const slas = await fetchGLPILegacy<SLA[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(slas)) {
            return slas;
        }

        return slas.filter(sla => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') return true;
                const slaVal = sla[key];
                if (slaVal === undefined || slaVal === null) return false;

                if (typeof slaVal === 'object' && slaVal !== null) {
                    const obj = slaVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) return true;
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) return true;
                    return false;
                }
                return String(slaVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getSLAById(id: number): Promise<SLA> {
        const response = await fetchGLPILegacy<SLA[]>(`/Sla/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`SLA #${id} non trouvé`);
        }
        return response[0];
    }

    async createSLA(sla: SLA): Promise<SLA> {
        return fetchGLPILegacy<SLA>('/Sla', {
            method: 'POST',
            body: JSON.stringify(sla)
        });
    }

    async updateSLA(id: number, sla: Partial<SLA>): Promise<SLA> {
        return fetchGLPILegacy<SLA>(`/Sla/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(sla)
        });
    }

    async deleteSLA(id: number): Promise<void> {
        return fetchGLPILegacy<void>(`/Sla/${id}`, {
            method: 'DELETE',
        });
    }
}

export const slaService = new SLAService();