import { fetchGLPI } from './fetchGLPI';

export interface Monitor {
    id?: number;
    name: string;
    comment?: string;
    serial?: string;
    otherserial?: string;
    is_deleted?: boolean;
    location?: unknown;
    [key: string]: unknown;
}

export interface MonitorFilters {
    name?: string;
    serial?: string;
    is_deleted?: boolean | string;
    [key: string]: unknown;
}

export interface IMonitorService {
    getAllMonitors(): Promise<Monitor[]>;
    getAll(filters?: MonitorFilters): Promise<Monitor[]>;
    getMonitorById(id: number): Promise<Monitor>;
    createMonitor(monitor: Monitor): Promise<Monitor>;
    updateMonitor(id: number, monitor: Partial<Monitor>): Promise<Monitor>;
    deleteMonitor(id: number): Promise<void>;
}

export class MonitorService implements IMonitorService {
    async getAllMonitors(): Promise<Monitor[]> {
        return this.getAll();
    }

    async getAll(filters?: MonitorFilters): Promise<Monitor[]> {
        let url = '/Assets/Monitor';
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

        const monitors = await fetchGLPI<Monitor[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(monitors)) {
            return monitors;
        }

        return monitors.filter(monitor => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const monitorVal = monitor[key];
                if (monitorVal === undefined || monitorVal === null) {
                    return false;
                }

                if (typeof monitorVal === 'object' && monitorVal !== null) {
                    const obj = monitorVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(monitorVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getMonitorById(id: number): Promise<Monitor> {
        const response = await fetchGLPI<Monitor[]>(`/Assets/Monitor/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Moniteur #${id} non trouvé`);
        }
        return response[0];
    }

    async createMonitor(monitor: Monitor): Promise<Monitor> {
        return fetchGLPI<Monitor>('/Assets/Monitor', {
            method: 'POST',
            body: JSON.stringify(monitor)
        });
    }

    async updateMonitor(id: number, monitor: Partial<Monitor>): Promise<Monitor> {
        return fetchGLPI<Monitor>(`/Assets/Monitor/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(monitor)
        });
    }

    async deleteMonitor(id: number): Promise<void> {
        return fetchGLPI<void>(`/Assets/Monitor/${id}`, {
            method: 'DELETE',
        });
    }
}

export const monitorService = new MonitorService();
