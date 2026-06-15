import { fetchGLPI } from './fetchGLPI';

export interface Project {
    id?: number;
    name: string;
    content?: string;
    comment?: string;
    date?: string;
    date_creation?: string;
    date_mod?: string;
    plan_start_date?: string | null;
    plan_end_date?: string | null;
    real_start_date?: string | null;
    real_end_date?: string | null;
    priority?: number;
    status?: unknown;
    is_deleted?: boolean;
    user_tech?: unknown;
    group_tech?: unknown;
    [key: string]: unknown;
}

export interface ProjectFilters {
    name?: string;
    priority?: number | string;
    status?: number | string;
    is_deleted?: boolean | string;
    [key: string]: unknown;
}

export interface IProjectService {
    getAllProjects(): Promise<Project[]>;
    getAll(filters?: ProjectFilters): Promise<Project[]>;
    getProjectById(id: number): Promise<Project>;
    createProject(project: Project): Promise<Project>;
    updateProject(id: number, project: Partial<Project>): Promise<Project>;
    deleteProject(id: number): Promise<void>;
}

export class ProjectService implements IProjectService {
    async getAllProjects(): Promise<Project[]> {
        return this.getAll();
    }

    async getAll(filters?: ProjectFilters): Promise<Project[]> {
        let url = '/Project/Project';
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

        const projects = await fetchGLPI<Project[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(projects)) {
            return projects;
        }

        return projects.filter(project => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const projectVal = project[key];
                if (projectVal === undefined || projectVal === null) {
                    return false;
                }

                if (typeof projectVal === 'object' && projectVal !== null) {
                    const obj = projectVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(projectVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getProjectById(id: number): Promise<Project> {
        const response = await fetchGLPI<Project[]>(`/Project/Project/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Projet #${id} non trouvé`);
        }
        return response[0];
    }

    async createProject(project: Project): Promise<Project> {
        return fetchGLPI<Project>('/Project/Project', {
            method: 'POST',
            body: JSON.stringify(project)
        });
    }

    async updateProject(id: number, project: Partial<Project>): Promise<Project> {
        return fetchGLPI<Project>(`/Project/Project/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(project)
        });
    }

    async deleteProject(id: number): Promise<void> {
        return fetchGLPI<void>(`/Project/Project/${id}`, {
            method: 'DELETE',
        });
    }
}

export const projectService = new ProjectService();
