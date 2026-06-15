import { fetchGLPI } from './fetchGLPI';

export interface Group {
    id?: number;
    name: string;
    comment?: string;
    completename?: string;
    is_requester?: boolean;
    is_assign?: boolean;
    [key: string]: unknown;
}

export interface GroupFilters {
    name?: string;
    [key: string]: unknown;
}

export interface IGroupService {
    getAllGroups(): Promise<Group[]>;
    getAll(filters?: GroupFilters): Promise<Group[]>;
    getGroupById(id: number): Promise<Group>;
    createGroup(group: Group): Promise<Group>;
    updateGroup(id: number, group: Partial<Group>): Promise<Group>;
    deleteGroup(id: number): Promise<void>;
}

export class GroupService implements IGroupService {
    async getAllGroups(): Promise<Group[]> {
        return this.getAll();
    }

    async getAll(filters?: GroupFilters): Promise<Group[]> {
        let url = '/Administration/Group';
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

        const groups = await fetchGLPI<Group[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(groups)) {
            return groups;
        }

        return groups.filter(group => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const groupVal = group[key];
                if (groupVal === undefined || groupVal === null) {
                    return false;
                }

                if (typeof groupVal === 'object' && groupVal !== null) {
                    const obj = groupVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(groupVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getGroupById(id: number): Promise<Group> {
        const response = await fetchGLPI<Group[]>(`/Administration/Group/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Groupe #${id} non trouvé`);
        }
        return response[0];
    }

    async createGroup(group: Group): Promise<Group> {
        return fetchGLPI<Group>('/Administration/Group', {
            method: 'POST',
            body: JSON.stringify(group)
        });
    }

    async updateGroup(id: number, group: Partial<Group>): Promise<Group> {
        return fetchGLPI<Group>(`/Administration/Group/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(group)
        });
    }

    async deleteGroup(id: number): Promise<void> {
        return fetchGLPI<void>(`/Administration/Group/${id}`, {
            method: 'DELETE',
        });
    }
}

export const groupService = new GroupService();
