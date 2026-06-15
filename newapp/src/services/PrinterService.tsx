import { fetchGLPI } from './fetchGLPI';

export interface Printer {
    id?: number;
    name: string;
    comment?: string;
    serial?: string;
    otherserial?: string;
    is_deleted?: boolean;
    location?: unknown;
    [key: string]: unknown;
}

export interface PrinterFilters {
    name?: string;
    serial?: string;
    is_deleted?: boolean | string;
    [key: string]: unknown;
}

export interface IPrinterService {
    getAllPrinters(): Promise<Printer[]>;
    getAll(filters?: PrinterFilters): Promise<Printer[]>;
    getPrinterById(id: number): Promise<Printer>;
    createPrinter(printer: Printer): Promise<Printer>;
    updatePrinter(id: number, printer: Partial<Printer>): Promise<Printer>;
    deletePrinter(id: number): Promise<void>;
}

export class PrinterService implements IPrinterService {
    async getAllPrinters(): Promise<Printer[]> {
        return this.getAll();
    }

    async getAll(filters?: PrinterFilters): Promise<Printer[]> {
        let url = '/Assets/Printer';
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

        const printers = await fetchGLPI<Printer[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(printers)) {
            return printers;
        }

        return printers.filter(printer => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const printerVal = printer[key];
                if (printerVal === undefined || printerVal === null) {
                    return false;
                }

                if (typeof printerVal === 'object' && printerVal !== null) {
                    const obj = printerVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(printerVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getPrinterById(id: number): Promise<Printer> {
        const response = await fetchGLPI<Printer[]>(`/Assets/Printer/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Imprimante #${id} non trouvée`);
        }
        return response[0];
    }

    async createPrinter(printer: Printer): Promise<Printer> {
        return fetchGLPI<Printer>('/Assets/Printer', {
            method: 'POST',
            body: JSON.stringify(printer)
        });
    }

    async updatePrinter(id: number, printer: Partial<Printer>): Promise<Printer> {
        return fetchGLPI<Printer>(`/Assets/Printer/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(printer)
        });
    }

    async deletePrinter(id: number): Promise<void> {
        return fetchGLPI<void>(`/Assets/Printer/${id}`, {
            method: 'DELETE',
        });
    }
}

export const printerService = new PrinterService();
