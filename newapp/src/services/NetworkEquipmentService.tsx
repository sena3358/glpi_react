import { fetchGLPI } from './fetchGLPI';

export interface NetworkEquipment {
    id?: number;
    name: string;
    comment?: string;
    serial?: string;
    otherserial?: string;
    is_deleted?: boolean;
    location?: unknown;
    [key: string]: unknown;
}

export interface NetworkEquipmentFilters {
    name?: string;
    serial?: string;
    is_deleted?: boolean | string;
    [key: string]: unknown;
}

export interface INetworkEquipmentService {
    getAllNetworkEquipments(): Promise<NetworkEquipment[]>;
    getAll(filters?: NetworkEquipmentFilters): Promise<NetworkEquipment[]>;
    getNetworkEquipmentById(id: number): Promise<NetworkEquipment>;
    createNetworkEquipment(networkEquipment: NetworkEquipment): Promise<NetworkEquipment>;
    updateNetworkEquipment(id: number, networkEquipment: Partial<NetworkEquipment>): Promise<NetworkEquipment>;
    deleteNetworkEquipment(id: number): Promise<void>;
}

export class NetworkEquipmentService implements INetworkEquipmentService {
    async getAllNetworkEquipments(): Promise<NetworkEquipment[]> {
        return this.getAll();
    }

    async getAll(filters?: NetworkEquipmentFilters): Promise<NetworkEquipment[]> {
        let url = '/Assets/NetworkEquipment';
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

        const networkEquipments = await fetchGLPI<NetworkEquipment[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(networkEquipments)) {
            return networkEquipments;
        }

        return networkEquipments.filter(equipment => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const equipmentVal = equipment[key];
                if (equipmentVal === undefined || equipmentVal === null) {
                    return false;
                }

                if (typeof equipmentVal === 'object' && equipmentVal !== null) {
                    const obj = equipmentVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(equipmentVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getNetworkEquipmentById(id: number): Promise<NetworkEquipment> {
        const response = await fetchGLPI<NetworkEquipment[]>(`/Assets/NetworkEquipment/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Équipement réseau #${id} non trouvé`);
        }
        return response[0];
    }

    async createNetworkEquipment(networkEquipment: NetworkEquipment): Promise<NetworkEquipment> {
        return fetchGLPI<NetworkEquipment>('/Assets/NetworkEquipment', {
            method: 'POST',
            body: JSON.stringify(networkEquipment)
        });
    }

    async updateNetworkEquipment(id: number, networkEquipment: Partial<NetworkEquipment>): Promise<NetworkEquipment> {
        return fetchGLPI<NetworkEquipment>(`/Assets/NetworkEquipment/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(networkEquipment)
        });
    }

    async deleteNetworkEquipment(id: number): Promise<void> {
        return fetchGLPI<void>(`/Assets/NetworkEquipment/${id}`, {
            method: 'DELETE',
        });
    }
}

export const networkEquipmentService = new NetworkEquipmentService();
