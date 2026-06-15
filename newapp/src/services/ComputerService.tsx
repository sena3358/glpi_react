import { fetchGLPI } from './fetchGLPI';

export interface Computer {
    id?: number;
    name: string;
    comment?: string;
    status?: unknown;
    entity?: unknown;
    is_recursive?: boolean;
    manufacturer?: unknown;
    user?: unknown;
    user_tech?: unknown;
    contact?: string;
    contact_num?: string;
    serial?: string;
    otherserial?: string;
    is_deleted?: boolean;
    location?: unknown;
    type?: unknown;
    model?: unknown;
    group?: unknown;
    group_tech?: unknown;
    network?: unknown;
    autoupdatesystem?: number;
    is_template?: boolean;
    template_name?: string;
    is_dynamic?: boolean;
    ticket_tco?: number;
    date_creation?: string;
    date_mod?: string;
    [key: string]: unknown;
}

export interface ComputerFilters {
    name?: string;
    serial?: string;
    contact?: string;
    status?: number | string;
    is_deleted?: boolean | string;
    [key: string]: unknown;
}

export interface IComputerService {
    getAllComputers(): Promise<Computer[]>;
    getAll(filters?: ComputerFilters): Promise<Computer[]>;
    getComputerById(id: number): Promise<Computer>;
    createComputer(computer: Computer): Promise<Computer>;
    updateComputer(id: number, computer: Partial<Computer>): Promise<Computer>;
    deleteComputer(id: number): Promise<void>;
}

export class ComputerService implements IComputerService {
    async getAllComputers(): Promise<Computer[]> {
        return this.getAll();
    }

    async getAll(filters?: ComputerFilters): Promise<Computer[]> {
        let url = '/Assets/Computer';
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

        const computers = await fetchGLPI<Computer[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(computers)) {
            return computers;
        }

        return computers.filter(computer => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const computerVal = computer[key];
                if (computerVal === undefined || computerVal === null) {
                    return false;
                }

                if (typeof computerVal === 'object' && computerVal !== null) {
                    const obj = computerVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(computerVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getComputerById(id: number): Promise<Computer> {
        const response = await fetchGLPI<Computer[]>(`/Assets/Computer/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Ordinateur #${id} non trouvé`);
        }
        return response[0];
    }

    async createComputer(computer: Computer): Promise<Computer> {
        return fetchGLPI<Computer>('/Assets/Computer', {
            method: 'POST',
            body: JSON.stringify(computer)
        });
    }

    async updateComputer(id: number, computer: Partial<Computer>): Promise<Computer> {
        return fetchGLPI<Computer>(`/Assets/Computer/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(computer)
        });
    }

    async deleteComputer(id: number): Promise<void> {
        return fetchGLPI<void>(`/Assets/Computer/${id}`, {
            method: 'DELETE',
        });
    }
}

export const computerService = new ComputerService();
