import { fetchGLPI } from './fetchGLPI';

export interface ITILCategory {
    id?: number;
    name: string;
    comment?: string;
    completename?: string;
    is_helpdeskvisible?: boolean;
    [key: string]: unknown;
}

export interface ITILCategoryFilters {
    name?: string;
    [key: string]: unknown;
}

export interface IITILCategoryService {
    getAllCategories(): Promise<ITILCategory[]>;
    getAll(filters?: ITILCategoryFilters): Promise<ITILCategory[]>;
    getCategoryById(id: number): Promise<ITILCategory>;
    createCategory(category: ITILCategory): Promise<ITILCategory>;
    updateCategory(id: number, category: Partial<ITILCategory>): Promise<ITILCategory>;
    deleteCategory(id: number): Promise<void>;
}

export class ITILCategoryService implements IITILCategoryService {
    async getAllCategories(): Promise<ITILCategory[]> {
        return this.getAll();
    }

    async getAll(filters?: ITILCategoryFilters): Promise<ITILCategory[]> {
        let url = '/Dropdowns/ITILCategory';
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

        const categories = await fetchGLPI<ITILCategory[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(categories)) {
            return categories;
        }

        return categories.filter(category => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const categoryVal = category[key];
                if (categoryVal === undefined || categoryVal === null) {
                    return false;
                }

                if (typeof categoryVal === 'object' && categoryVal !== null) {
                    const obj = categoryVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(categoryVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getCategoryById(id: number): Promise<ITILCategory> {
        const response = await fetchGLPI<ITILCategory[]>(`/Dropdowns/ITILCategory/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Catégorie ITIL #${id} non trouvée`);
        }
        return response[0];
    }

    async createCategory(category: ITILCategory): Promise<ITILCategory> {
        return fetchGLPI<ITILCategory>('/Dropdowns/ITILCategory', {
            method: 'POST',
            body: JSON.stringify(category)
        });
    }

    async updateCategory(id: number, category: Partial<ITILCategory>): Promise<ITILCategory> {
        return fetchGLPI<ITILCategory>(`/Dropdowns/ITILCategory/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(category)
        });
    }

    async deleteCategory(id: number): Promise<void> {
        return fetchGLPI<void>(`/Dropdowns/ITILCategory/${id}`, {
            method: 'DELETE',
        });
    }
}

export const itilCategoryService = new ITILCategoryService();
