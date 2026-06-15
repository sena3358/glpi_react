export const SQLITE_BASE_URL = 'http://localhost:8080';

export const fetchSqlite = async <T = unknown>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> => {
    const method = options.method?.toUpperCase() || 'GET';
    const headers: HeadersInit = {
        'Accept': 'application/json',
        ...(options.headers || {}),
    };

    if (method !== 'GET' && method !== 'DELETE' && !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const config: RequestInit = {
        ...options,
        headers,
    };

    const url = `${SQLITE_BASE_URL}${endpoint}`;
    const response = await fetch(url, config);

    if (!response.ok) {
        throw new Error(`Erreur API Sqlite: ${response.status} ${response.statusText}`);
    }

    if (response.status === 204) {
        return {} as T;
    }

    return response.json();
};
