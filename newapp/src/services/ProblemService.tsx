import { fetchGLPI } from './fetchGLPI';

export interface Problem {
    id?: number;
    name: string;
    content: string;
    status?: unknown;
    urgency?: number;
    impact?: number;
    priority?: number;
    date?: string;
    date_creation?: string;
    date_mod?: string;
    is_deleted?: boolean;
    [key: string]: unknown;
}

export interface ProblemFilters {
    name?: string;
    urgency?: number | string;
    priority?: number | string;
    status?: number | string;
    is_deleted?: boolean | string;
    [key: string]: unknown;
}

export interface IProblemService {
    getAllProblems(): Promise<Problem[]>;
    getAll(filters?: ProblemFilters): Promise<Problem[]>;
    getProblemById(id: number): Promise<Problem>;
    createProblem(problem: Problem): Promise<Problem>;
    updateProblem(id: number, problem: Partial<Problem>): Promise<Problem>;
    deleteProblem(id: number): Promise<void>;
}

export class ProblemService implements IProblemService {
    async getAllProblems(): Promise<Problem[]> {
        return this.getAll();
    }

    async getAll(filters?: ProblemFilters): Promise<Problem[]> {
        let url = '/Assistance/Problem';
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

        const problems = await fetchGLPI<Problem[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(problems)) {
            return problems;
        }

        return problems.filter(problem => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const problemVal = problem[key];
                if (problemVal === undefined || problemVal === null) {
                    return false;
                }

                if (typeof problemVal === 'object' && problemVal !== null) {
                    const obj = problemVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(problemVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getProblemById(id: number): Promise<Problem> {
        const response = await fetchGLPI<Problem[]>(`/Assistance/Problem/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Problème #${id} non trouvé`);
        }
        return response[0];
    }

    async createProblem(problem: Problem): Promise<Problem> {
        return fetchGLPI<Problem>('/Assistance/Problem', {
            method: 'POST',
            body: JSON.stringify(problem)
        });
    }

    async updateProblem(id: number, problem: Partial<Problem>): Promise<Problem> {
        return fetchGLPI<Problem>(`/Assistance/Problem/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(problem)
        });
    }

    async deleteProblem(id: number): Promise<void> {
        return fetchGLPI<void>(`/Assistance/Problem/${id}`, {
            method: 'DELETE',
        });
    }
}

export const problemService = new ProblemService();
