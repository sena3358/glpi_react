import { fetchGLPI } from './fetchGLPI';

export interface State {
    id?: number;
    name: string;
    comment?: string;
    [key: string]: unknown;
}

export interface IStateService {
    getAllStates(): Promise<State[]>;
    createState(state: State): Promise<State>;
}

export class StateService implements IStateService {
    async getAllStates(): Promise<State[]> {
        return fetchGLPI<State[]>('/Dropdowns/State', { method: 'GET' });
    }

    async createState(state: State): Promise<State> {
        return fetchGLPI<State>('/Dropdowns/State', {
            method: 'POST',
            body: JSON.stringify(state)
        });
    }
}

export const stateService = new StateService();
