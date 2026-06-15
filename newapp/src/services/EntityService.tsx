import { fetchGLPI } from './fetchGLPI';

export interface Entity {
    id?: number;
    name: string;
    comment?: string;
    completename?: string;
    [key: string]: unknown;
}

export interface EntityFilters {
    name?: string;
    [key: string]: unknown;
}

export interface IEntityService {
    getAllEntities(): Promise<Entity[]>;
    getAll(filters?: EntityFilters): Promise<Entity[]>;
    getEntityById(id: number): Promise<Entity>;
    createEntity(entity: Entity): Promise<Entity>;
    updateEntity(id: number, entity: Partial<Entity>): Promise<Entity>;
    deleteEntity(id: number): Promise<void>;
}

export class EntityService implements IEntityService {
    async getAllEntities(): Promise<Entity[]> {
        return this.getAll();
    }

    async getAll(filters?: EntityFilters): Promise<Entity[]> {
        let url = '/Administration/Entity';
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

        const entities = await fetchGLPI<Entity[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(entities)) {
            return entities;
        }

        return entities.filter(entity => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const entityVal = entity[key];
                if (entityVal === undefined || entityVal === null) {
                    return false;
                }

                if (typeof entityVal === 'object' && entityVal !== null) {
                    const obj = entityVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(entityVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getEntityById(id: number): Promise<Entity> {
        const response = await fetchGLPI<Entity[]>(`/Administration/Entity/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Entité #${id} non trouvé`);
        }
        return response[0];
    }

    async createEntity(entity: Entity): Promise<Entity> {
        return fetchGLPI<Entity>('/Administration/Entity', {
            method: 'POST',
            body: JSON.stringify(entity)
        });
    }

    async updateEntity(id: number, entity: Partial<Entity>): Promise<Entity> {
        return fetchGLPI<Entity>(`/Administration/Entity/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(entity)
        });
    }

    async deleteEntity(id: number): Promise<void> {
        return fetchGLPI<void>(`/Administration/Entity/${id}`, {
            method: 'DELETE',
        });
    }
}

export const entityService = new EntityService();
