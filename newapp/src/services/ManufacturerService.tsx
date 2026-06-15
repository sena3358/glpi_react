import { fetchGLPI } from './fetchGLPI';

export interface Manufacturer {
    id?: number;
    name: string;
    comment?: string;
    [key: string]: unknown;
}

export interface IManufacturerService {
    getAllManufacturers(): Promise<Manufacturer[]>;
    createManufacturer(manufacturer: Manufacturer): Promise<Manufacturer>;
}

export class ManufacturerService implements IManufacturerService {
    async getAllManufacturers(): Promise<Manufacturer[]> {
        return fetchGLPI<Manufacturer[]>('/Dropdowns/Manufacturer', { method: 'GET' });
    }

    async createManufacturer(manufacturer: Manufacturer): Promise<Manufacturer> {
        return fetchGLPI<Manufacturer>('/Dropdowns/Manufacturer', {
            method: 'POST',
            body: JSON.stringify(manufacturer)
        });
    }
}

export const manufacturerService = new ManufacturerService();
