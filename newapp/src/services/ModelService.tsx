import { fetchGLPI } from './fetchGLPI';

export interface Model {
    id?: number;
    name: string;
    [key: string]: unknown;
}

export interface IModelService {
    getAllModels(itemtype: string): Promise<Model[]>;
    createModel(itemtype: string, model: Model): Promise<Model>;
}

export class ModelService implements IModelService {
    async getAllModels(itemtype: string): Promise<Model[]> {
        const normalized = itemtype.charAt(0).toUpperCase() + itemtype.slice(1).toLowerCase();
        return fetchGLPI<Model[]>(`/Dropdowns/${normalized}Model`, { method: 'GET' });
    }

    async createModel(itemtype: string, model: Model): Promise<Model> {
        const normalized = itemtype.charAt(0).toUpperCase() + itemtype.slice(1).toLowerCase();
        return fetchGLPI<Model>(`/Dropdowns/${normalized}Model`, {
            method: 'POST',
            body: JSON.stringify(model)
        });
    }
}

export const modelService = new ModelService();
