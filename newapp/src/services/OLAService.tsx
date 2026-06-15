import { fetchGLPILegacy } from './fetchGLPI';

export interface OLA {
    id?: number;
    name: string;
    comment?: string;
    [key: string]: unknown;
}

export interface OLAFilters {
    name?: string;
    [key: string]: unknown;
}

export interface IOLAService {
    getAllOLAs(): Promise<OLA[]>;
    getAll(filters?: OLAFilters): Promise<OLA[]>;
    getOLAById(id: number): Promise<OLA>;
    createOLA(ola: OLA): Promise<OLA>;
    updateOLA(id: number, ola: Partial<OLA>): Promise<OLA>;
    deleteOLA(id: number): Promise<void>;
}

export class OLAService implements IOLAService {
    async getAllOLAs(): Promise<OLA[]> {
        return this.getAll();
    }

    async getAll(filters?: OLAFilters): Promise<OLA[]> {
        // GLPI API : Les OLA sont à la racine (/Ola) et non dans /Dropdowns/Ola
        let url = '/Ola';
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

        const olas = await fetchGLPILegacy<OLA[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(olas)) {
            return olas;
        }

        return olas.filter(ola => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') return true;
                const olaVal = ola[key];
                if (olaVal === undefined || olaVal === null) return false;

                if (typeof olaVal === 'object' && olaVal !== null) {
                    const obj = olaVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) return true;
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) return true;
                    return false;
                }

                return String(olaVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getOLAById(id: number): Promise<OLA> {
        const response = await fetchGLPILegacy<OLA[]>(`/Ola/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`OLA #${id} non trouvé`);
        }
        return response[0];
    }

    async createOLA(ola: OLA): Promise<OLA> {
        return fetchGLPILegacy<OLA>('/Ola', {
            method: 'POST',
            body: JSON.stringify(ola)
        });
    }

    async updateOLA(id: number, ola: Partial<OLA>): Promise<OLA> {
        return fetchGLPILegacy<OLA>(`/Ola/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(ola)
        });
    }

    async deleteOLA(id: number): Promise<void> {
        return fetchGLPILegacy<void>(`/Ola/${id}`, {
            method: 'DELETE',
        });
    }
}

// Changement de groupService à olaService pour correspondre à l'import de TicketFormulaire.tsx
export const olaService = new OLAService();