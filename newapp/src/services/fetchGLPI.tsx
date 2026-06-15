import { AuthService } from './AuthService';

export const BASE_URL = '';
export const API_PREFIX = '/api.php/v2.3';

// Le type est inféré automatiquement en string (Nettoyage Total TypeScript)
export let GLOBAL_TOKEN = localStorage.getItem('glpi_oauth_token') || '';

const CLIENT_ID = '15c3cc1d6d7335f1ee064dc35e1662e8fec51878bbfb8120b0b67196a0f56785';
const CLIENT_SECRET = '67d94aa9f953e630fb065585f633e5f0989401d2fd89b63b8fef94e9a1be1b71';
const USERNAME = 'glpi';
const PASSWORD = 'glpi';

const MAX_RETRIES = 5;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const onRefreshed = (token: string) => {
    refreshSubscribers.forEach((callback) => callback(token));
    refreshSubscribers = [];
};

export const loginGLPI = async (): Promise<string> => {
    const params = new URLSearchParams();
    params.append('grant_type', 'password');
    params.append('client_id', CLIENT_ID);
    params.append('client_secret', CLIENT_SECRET);
    params.append('username', USERNAME);
    params.append('password', PASSWORD);
    params.append('scope', 'api');

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            const response = await fetch(`${BASE_URL}/api.php/v2.3/token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: params.toString()
            });

            if (!response.ok) {
                throw new Error(`Erreur HTTP: ${response.status}`);
            }

            const data = await response.json();
            if (data.access_token) {
                GLOBAL_TOKEN = data.access_token;
                localStorage.setItem('glpi_oauth_token', data.access_token);
                return GLOBAL_TOKEN;
            }
            throw new Error('Token manquant dans la réponse de login');
        } catch (error) {
            console.warn(`[fetchGLPI] Échec de la tentative de login ${attempt}/${MAX_RETRIES}:`, error);
            if (attempt === MAX_RETRIES) {
                throw new Error(
                    `Erreur lors du login GLPI après ${MAX_RETRIES} essais.`,
                    { cause: error }
                );
            }
            await delay(attempt * 300);
        }
    }
    throw new Error('Échec inattendu du processus de login');
};

export const fetchGLPI = async <T = unknown>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> => {
    const method = options.method?.toUpperCase() || 'GET';
    const requestUrl = new URL(endpoint, 'http://glpi.local');

    const executeRequest = async (token: string) => {
        const headers: HeadersInit = {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
        };

        // Si le corps est un FormData, le navigateur doit générer lui-même le Content-Type Multipart
        if (method !== 'GET' && method !== 'DELETE' && !(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        // Fusionner et nettoyer si 'MULTIPART_FORM_DATA' a été forcé dans les options
        const mergedHeaders = {
            ...headers,
            ...(options.headers || {}),
        };

        if ((mergedHeaders as Record<string, string>)['Content-Type'] === 'MULTIPART_FORM_DATA') {
            delete (mergedHeaders as Record<string, string>)['Content-Type'];
        }

        return fetch(`${BASE_URL}${API_PREFIX}${requestUrl.pathname}${requestUrl.search}`, {
            ...options,
            headers: mergedHeaders,
        });
    };

    let response = await executeRequest(GLOBAL_TOKEN);
    let isTokenInvalid = response.status === 401;

    if (response.status === 400) {
        const clonedResponse = response.clone();
        try {
            const errorData = await clonedResponse.json();
            if (errorData.title === 'Invalid OAuth token' || errorData.status === 'ERROR_INVALID_PARAMETER') {
                isTokenInvalid = true;
            }
        } catch {
            // Ignorer si le corps n'est pas du JSON valide
        }
    }

    if (isTokenInvalid) {
        if (!isRefreshing) {
            isRefreshing = true;
            loginGLPI().then((newToken) => {
                isRefreshing = false;
                onRefreshed(newToken);
            }).catch((err) => {
                isRefreshing = false;
                console.error("Échec définitif du rafraîchissement du token après 5 tentatives:", err);
                onRefreshed('');
            });
        }

        const retryOriginalRequest = new Promise<Response>((resolve) => {
            refreshSubscribers.push((newToken: string) => {
                if (newToken) {
                    resolve(executeRequest(newToken));
                } else {
                    resolve(response);
                }
            });
        });

        response = await retryOriginalRequest;
    }

    if (!response.ok) {
        throw new Error(`Erreur API GLPI: ${response.status} ${response.statusText}`);
    }

    if (response.status === 204) {
        return {} as T;
    }

    return response.json();
};

export const fetchGLPILegacy = async <T = unknown>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> => {
    const API_REST_PREFIX = '/apirest.php';
    const requestUrl = new URL(endpoint, 'http://glpi.local');

    let sessionToken = AuthService.getSessionToken();

    const USER_TOKEN = 'UZX5PlyucLOffPvm1vj5gzrAX5uwJ45Os8ucZmB8';
    const APP_TOKEN = '3NcvoXFCcgVev2Xta6CdeuwfeIfa02Xe2bNiXcJR';

    if (!sessionToken) {
        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                sessionToken = await AuthService.loginWithUserToken(USER_TOKEN, APP_TOKEN, BASE_URL);
                break;
            } catch (error) {
                console.warn(`[fetchGLPILegacy] Échec de la tentative d'initSession ${attempt}/${MAX_RETRIES}:`, error);
                if (attempt === MAX_RETRIES) {
                    throw new Error(
                        `Erreur API GLPI Legacy (initSession) après ${MAX_RETRIES} essais.`,
                        { cause: error }
                    );
                }
                await delay(attempt * 300);
            }
        }
    }

    // 🌟 Préparation dynamique des en-têtes
    const headers: HeadersInit = {
        'Content-Type': 'application/json', // Valeur par défaut
        ...(options.headers || {}),
    };

    // 🌟 INTERCEPTION MUTLIPART : Si le body est un FormData ou si l'on a passé l'alias MULTIPART_FORM_DATA, 
    // on retire complètement l'en-tête 'Content-Type' pour laisser le navigateur injecter le boundary binaire.
    if (options.body instanceof FormData || (headers as Record<string, string>)['Content-Type'] === 'MULTIPART_FORM_DATA') {
        delete (headers as Record<string, string>)['Content-Type'];
    }

    if (sessionToken) {
        headers['Session-Token'] = sessionToken;
        if (APP_TOKEN) {
            headers['App-Token'] = APP_TOKEN;
        }
    }

    const config: RequestInit = {
        ...options,
        headers,
    };

    const url = `${BASE_URL}${API_REST_PREFIX}${requestUrl.pathname}${requestUrl.search}`;
    const response = await fetch(url, config);

    if (!response.ok) {
        throw new Error(`Erreur API GLPI Legacy: ${response.status} ${response.statusText}`);
    }

    if (response.status === 204) {
        return {} as T;
    }

    return response.json();
};