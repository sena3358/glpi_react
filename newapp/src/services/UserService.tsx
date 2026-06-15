import { fetchGLPI } from './fetchGLPI';

export interface User {
    id?: number;
    username: string;
    realname?: string;
    firstname?: string;
    password?: string;
    password2?: string;
    phone?: string;
    phone2?: string;
    mobile?: string;
    comment?: string;
    is_active?: boolean;
    is_deleted?: boolean;
    location?: unknown;
    authtype?: number;
    default_profile?: unknown;
    default_entity?: unknown;
    title?: unknown;
    category?: unknown;
    registration_number?: string;
    begin_date?: string;
    end_date?: string;
    nickname?: string;
    substitution_start_date?: string | null;
    substitution_end_date?: string | null;
    date_creation?: string;
    date_mod?: string;
    [key: string]: unknown;
}

export interface UserFilters {
    username?: string;
    realname?: string;
    firstname?: string;
    is_active?: boolean | string;
    is_deleted?: boolean | string;
    [key: string]: unknown;
}

export interface IUserService {
    getAllUsers(): Promise<User[]>;
    getAll(filters?: UserFilters): Promise<User[]>;
    getUserById(id: number): Promise<User>;
    createUser(user: User): Promise<User>;
    updateUser(id: number, user: Partial<User>): Promise<User>;
    deleteUser(id: number): Promise<void>;
}

export class UserService implements IUserService {
    async getAllUsers(): Promise<User[]> {
        return this.getAll();
    }

    async getAll(filters?: UserFilters): Promise<User[]> {
        let url = '/Administration/User';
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

        const users = await fetchGLPI<User[]>(url, {
            method: 'GET',
        });

        if (!filters || !Array.isArray(users)) {
            return users;
        }

        return users.filter(user => {
            return Object.entries(filters).every(([key, val]) => {
                if (val === undefined || val === null || val === '') {
                    return true;
                }
                const userVal = user[key];
                if (userVal === undefined || userVal === null) {
                    return false;
                }

                if (typeof userVal === 'object' && userVal !== null) {
                    const obj = userVal as Record<string, unknown>;
                    if ('id' in obj && String(obj.id) === String(val)) {
                        return true;
                    }
                    if ('name' in obj && String(obj.name).toLowerCase().includes(String(val).toLowerCase())) {
                        return true;
                    }
                    return false;
                }

                return String(userVal).toLowerCase().includes(String(val).toLowerCase());
            });
        });
    }

    async getUserById(id: number): Promise<User> {
        const response = await fetchGLPI<User[]>(`/Administration/User/${id}`, {
            method: 'GET',
        });
        if (!response || response.length === 0) {
            throw new Error(`Utilisateur #${id} non trouvé`);
        }
        return response[0];
    }

    async createUser(user: User): Promise<User> {
        return fetchGLPI<User>('/Administration/User', {
            method: 'POST',
            body: JSON.stringify(user)
        });
    }

    async updateUser(id: number, user: Partial<User>): Promise<User> {
        return fetchGLPI<User>(`/Administration/User/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(user)
        });
    }

    async deleteUser(id: number): Promise<void> {
        return fetchGLPI<void>(`/Administration/User/${id}`, {
            method: 'DELETE',
        });
    }
}

export const userService = new UserService();
