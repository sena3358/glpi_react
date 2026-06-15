import { fetchGLPI } from './fetchGLPI';

export interface Change {
    id?: number;
    name: string;
    content: string;
    status?: unknown;
    urgency?: number;
    impact?: number;
    priority?: number;
    date?: string;
    date_creation?: string;
    date_mod?: string;
    is_deleted?: boolean;
    [key: string]: unknown;
}

export interface ChangeFilters {
    name?: string;
    urgency?: number | string;
    priority?: number | string;
    status?: number | string;
    is_deleted?: boolean | string;
    [key: string]: unknown;
}

export interface IChangeService {
    getAllChanges(): Promise<Change[]>;
    getAll(filters?: ChangeFilters): Promise<Change[]>;
    getChangeById(id: number): Promise<Change>;
    createChange(change: Change): Promise<Change>;
    updateChange(id: number, change: Partial<Change>): Promise<Change>;
    deleteChange(id: number): Promise<void>;
}

export class ChangeService implements IChangeService {
    async getAllChanges(): Promise<Change[]> {
        return this.getAll();
    }

    async getAll(filters?: ChangeFilters): Promise<Change[]> {
        let url = '/Assistance/Change';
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

        const changes = await fetchGLPI<Change[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(changes)) {
            return changes;
        }

        return changes.filter(change => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const changeVal = change[key];
                if (changeVal === undefined || changeVal === null) {
                    return false;
                }

                if (typeof changeVal === 'object' && changeVal !== null) {
                    const obj = changeVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(changeVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getChangeById(id: number): Promise<Change> {
        const response = await fetchGLPI<Change[]>(`/Assistance/Change/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Changement #${id} non trouvé`);
        }
        return response[0];
    }

    async createChange(change: Change): Promise<Change> {
        return fetchGLPI<Change>('/Assistance/Change', {
            method: 'POST',
            body: JSON.stringify(change)
        });
    }

    async updateChange(id: number, change: Partial<Change>): Promise<Change> {
        return fetchGLPI<Change>(`/Assistance/Change/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(change)
        });
    }

    async deleteChange(id: number): Promise<void> {
        return fetchGLPI<void>(`/Assistance/Change/${id}`, {
            method: 'DELETE',
        });
    }
}

export const changeService = new ChangeService();
