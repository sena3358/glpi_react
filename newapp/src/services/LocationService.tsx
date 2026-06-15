import { fetchGLPI } from './fetchGLPI';

export interface Location {
    id?: number;
    name: string;
    comment?: string;
    completename?: string;
    [key: string]: unknown;
}

export interface LocationFilters {
    name?: string;
    [key: string]: unknown;
}

export interface ILocationService {
    getAllLocations(): Promise<Location[]>;
    getAll(filters?: LocationFilters): Promise<Location[]>;
    getLocationById(id: number): Promise<Location>;
    createLocation(location: Location): Promise<Location>;
    updateLocation(id: number, location: Partial<Location>): Promise<Location>;
    deleteLocation(id: number): Promise<void>;
}

export class LocationService implements ILocationService {
    async getAllLocations(): Promise<Location[]> {
        return this.getAll();
    }

    async getAll(filters?: LocationFilters): Promise<Location[]> {
        let url = '/Dropdowns/Location';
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

        const locations = await fetchGLPI<Location[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(locations)) {
            return locations;
        }

        return locations.filter(location => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const locationVal = location[key];
                if (locationVal === undefined || locationVal === null) {
                    return false;
                }

                if (typeof locationVal === 'object' && locationVal !== null) {
                    const obj = locationVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(locationVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getLocationById(id: number): Promise<Location> {
        const response = await fetchGLPI<Location[]>(`/Dropdowns/Location/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Localisation #${id} non trouvé`);
        }
        return response[0];
    }

    async createLocation(location: Location): Promise<Location> {
        return fetchGLPI<Location>('/Dropdowns/Location', {
            method: 'POST',
            body: JSON.stringify(location)
        });
    }

    async updateLocation(id: number, location: Partial<Location>): Promise<Location> {
        return fetchGLPI<Location>(`/Dropdowns/Location/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(location)
        });
    }

    async deleteLocation(id: number): Promise<void> {
        return fetchGLPI<void>(`/Dropdowns/Location/${id}`, {
            method: 'DELETE',
        });
    }
}

export const locationService = new LocationService();
