import { fetchGLPI, fetchGLPILegacy } from './fetchGLPI';

export interface Element {
    id?: number;
    name: string;
    itemtype: string;
    date_creation?: string;
    date_mod?: string;
    is_deleted?: boolean;
    status?: number | string | { id: number; name?: string };
    [key: string]: unknown;
}

export interface ElementFilters {
    itemtype?: string; // 'Computer', 'Monitor', 'NetworkEquipment', etc.
    name?: string;
    status?: string | number;
    is_deleted?: boolean | string;
    limit?: number | string;
    range?: string;
}

// Interface pour les détails complets d'un élément (avec les relations)
export interface ElementDetails {
    id: number;
    name: string;
    itemtype: string;
    comment?: string | null;
    serial?: string | null;
    otherserial?: string | null;
    is_deleted?: boolean;
    date_creation?: string;
    date_mod?: string;
    status?: { id: number; name: string };
    entity?: { id: number; name: string; completename?: string };
    manufacturer?: { id: number; name: string };
    user?: { id: number; name: string };
    user_tech?: { id: number; name: string } | null;
    location?: { id: number; name: string };
    model?: { id: number; name: string };
    group?: { id: number; name: string };
}

class ElementService {
    // Dictionnaire de correspondance complet des types hérités avec leurs endpoints réels GLPI Core
    private legacyEndpoints: Record<string, string> = {
        'pdu': '/PDU',
        'enclosure': '/Enclosure',
        'peripheral': '/Peripheral',
        'passivedcequipment': '/PassiveDCEquipment',
        'cable': '/Cable',
        'rack': '/Rack',
        'software': '/Software',
        'softwarelicense': '/SoftwareLicense',
        'certificate': '/Certificate',
        'appliance': '/Appliance'
    };

    private nameCache: Record<string, string> = {};

    private async resolveName(type: string, id: number): Promise<string> {
        if (!id) return '';
        const cacheKey = `${type}_${id}`;
        if (this.nameCache[cacheKey]) {
            return this.nameCache[cacheKey];
        }
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const data = await fetchGLPILegacy<any>(`/${type}/${id}`, { method: 'GET' });
            const name = data?.completename || data?.name || `${type} ID ${id}`;
            this.nameCache[cacheKey] = name;
            return name;
        } catch {
            return `${type} ID ${id}`;
        }
    }

    /**
     * Normalise les données issues de l'API Legacy pour correspondre à l'interface Element / ElementDetails
     * qui attend des objets pour status, location, etc. (format de l'API v2.3).
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private async normalizeLegacyItem(item: Record<string, any>): Promise<any> {
        if (!item) return item;
        const normalized = { ...item };

        console.log(`[normalizeLegacyItem] ItemType: ${item.itemtype || 'unknown'}, ID: ${item.id}, Raw Item:`, item);

        // Résolution du statut : states_id (Legacy) ou status déjà objet (v2)
        const statesId = Number(item.states_id);

        if (statesId > 0) {
            const name = await this.resolveName('State', statesId);
            normalized.status = { id: statesId, name };
        } else if (!item.status || (typeof item.status !== 'object')) {
            // Aucun statut connu — on ne pose pas de valeur pour éviter "N/A" trompeur
            normalized.status = null;
        }

        const locationsId = Number(item.locations_id);
        if (locationsId > 0) {
            const name = await this.resolveName('Location', locationsId);
            normalized.location = { id: locationsId, name };
        }

        const manufacturersId = Number(item.manufacturers_id);
        if (manufacturersId > 0) {
            const name = await this.resolveName('Manufacturer', manufacturersId);
            normalized.manufacturer = { id: manufacturersId, name };
        }

        const usersId = Number(item.users_id);
        if (usersId > 0) {
            const name = await this.resolveName('User', usersId);
            normalized.user = { id: usersId, name };
        }

        const groupsId = Number(item.groups_id);
        if (groupsId > 0) {
            const name = await this.resolveName('Group', groupsId);
            normalized.group = { id: groupsId, name };
        }

        const entitiesId = Number(item.entities_id);
        if (entitiesId > 0) {
            const name = await this.resolveName('Entity', entitiesId);
            normalized.entity = { id: entitiesId, name };
        }

        return normalized;
    }

    /**
     * Vérifie si le type d'équipement appartient à la liste des types Legacy / Historiques
     */
    isLegacyType(type: string): boolean {
        if (!type) return false;
        const typeLower = type.toLowerCase();

        // Si le type est explicitement dans notre dictionnaire legacy
        if (this.legacyEndpoints[typeLower]) {
            return true;
        }

        // Fallback de sécurité sur les anciens types
        const legacyTypes = ['pdu', 'enclosure', 'peripheral', 'passivedcequipment', 'cable', 'rack', 'software', 'softwarelicense', 'certificate', 'appliance'];
        return legacyTypes.includes(typeLower);
    }

    /**
     * Récupère tous les éléments en fonction des filtres appliqués
     */
    async getAll(filters: ElementFilters = {}): Promise<Element[]> {
        // Auto-pagination pour récupérer TOUT par défaut si pas de limite/range
        if (filters.limit === undefined && !filters.range) {
            const pageSize = 500;
            let allData: Element[] = [];
            for (let offset = 0; ; offset += pageSize) {
                const page = await this.getAll({ ...filters, limit: pageSize, range: `${offset}-${offset + pageSize - 1}` });
                if (page.length === 0) break;
                allData = allData.concat(page);
                if (page.length < pageSize) break;
            }
            return allData;
        }

        const queryParams = new URLSearchParams();
        if (filters.name) queryParams.append('name', filters.name);
        if (filters.status) queryParams.append('status', String(filters.status));
        if (filters.is_deleted !== undefined) queryParams.append('is_deleted', String(filters.is_deleted));
        if (filters.limit !== undefined) queryParams.append('limit', String(filters.limit));
        if (filters.range) {
            queryParams.append('range', filters.range);
        }

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';

        // Cas 1: Recherche globale sur un type d'équipement précis
        if (filters.itemtype) {
            const typeLower = filters.itemtype.toLowerCase();

            if (this.isLegacyType(filters.itemtype)) {
                // Utilise l'endpoint réel (ex: /NetworkPort si c'est un Socket)
                const endpoint = this.legacyEndpoints[typeLower] || `/${filters.itemtype}`;
                const data = await fetchGLPILegacy<Element[]>(`${endpoint}${queryString}`, {
                    method: 'GET',
                });
                const items = Array.isArray(data) ? data : [];
                return await Promise.all(
                    items
                        .filter(item => item !== null && item !== undefined)
                        .map(async item => ({
                            ...(await this.normalizeLegacyItem(item)),
                            itemtype: filters.itemtype || item.itemtype // Conserve 'Socket' pour l'UI
                        }))
                );
            } else {
                // API v2.3 High level standard (Computer, Monitor, etc.)
                const formattedType = filters.itemtype.charAt(0).toUpperCase() + filters.itemtype.slice(1).toLowerCase();
                const data = await fetchGLPI<Element[]>(`/Assets/${formattedType}${queryString}`, {
                    method: 'GET',
                });
                return (Array.isArray(data) ? data : [])
                    .filter(item => item !== null && item !== undefined)
                    .map(item => ({
                        ...item,
                        itemtype: formattedType
                    }));
            }
        }

        // Cas 2: Recherche globale mixte (si itemtype n'est pas fourni dans les filtres)
        // On interroge parallèlement les types standards et les types hérités mappés
        // PDU et Socket sont gérés via legacyEndpoints (ci-dessous) pour résoudre le statut correctement
        const standardTypes = ['Computer', 'Monitor', 'Printer', 'NetworkEquipment', 'Phone', 'Socket'];
        const legacyTypesToFetch = Object.keys(this.legacyEndpoints);

        const promises = [
            ...standardTypes.map(async (type) => {
                try {
                    const data = await fetchGLPI<Element[]>(`/Assets/${type}${queryString}`, { method: 'GET' });
                    return (Array.isArray(data) ? data : [])
                        .filter(item => item !== null && item !== undefined)
                        .map(item => ({ ...item, itemtype: type }));
                } catch {
                    return [];
                }
            }),
            ...legacyTypesToFetch.map(async (typeKey) => {
                try {
                    const endpoint = this.legacyEndpoints[typeKey];
                    // Retrouver la casse d'origine propre (ex: 'PDU', 'Socket', 'Enclosure')
                    const typeKeyUpper: Record<string, string> = { 'pdu': 'PDU', 'socket': 'Socket' };
                    const originalCaseType = typeKeyUpper[typeKey] ?? (typeKey.charAt(0).toUpperCase() + typeKey.slice(1));
                    const data = await fetchGLPILegacy<Element[]>(`${endpoint}${queryString}`, { method: 'GET' });
                    const items = Array.isArray(data) ? data : [];
                    return await Promise.all(
                        items
                            .filter(item => item !== null && item !== undefined)
                            .map(async item => ({ ...(await this.normalizeLegacyItem(item)), itemtype: originalCaseType }))
                    );
                } catch {
                    return [];
                }
            })
        ];

        const results = await Promise.all(promises);
        return results.flat();
    }

    /**
     * Récupère un élément unique par son ID et son Type
     */
    async getElementById(id: number, type: string): Promise<Element> {
        let response: unknown;
        const typeLower = type.toLowerCase();

        if (this.isLegacyType(type)) {
            // Récupère l'endpoint correct (ex: /NetworkPort pour un 'Socket')
            const endpoint = this.legacyEndpoints[typeLower] || `/${type}`;
            response = await fetchGLPILegacy<Element>(`${endpoint}/${id}`, {
                method: 'GET',
            });
            if (response) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                response = await this.normalizeLegacyItem(response as Record<string, any>);
            }
        } else {
            // API v2.3 standard
            const formattedType = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
            response = await fetchGLPI<Element[]>(`/Assets/${formattedType}/${id}`, {
                method: 'GET',
            });
        }

        // Normaliser la réponse (l'API standard renvoie parfois un tableau)
        const item = Array.isArray(response) ? response[0] : response;
        if (!item) {
            throw new Error(`Élément ${type} #${id} non trouvé`);
        }

        return { ...(item as Element), itemtype: type };
    }

    /**
     * Récupère les détails complets d'un élément (avec jointures d'entités, statuts, fabricants...)
     */
    async getElementDetails(id: number, type: string): Promise<ElementDetails> {
        let response: unknown;
        const typeLower = type.toLowerCase();

        if (this.isLegacyType(type)) {
            const endpoint = this.legacyEndpoints[typeLower] || `/${type}`;
            response = await fetchGLPILegacy<ElementDetails>(`${endpoint}/${id}`, {
                method: 'GET',
            });
            if (response) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                response = await this.normalizeLegacyItem(response as Record<string, any>);
            }
        } else {
            const formattedType = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
            response = await fetchGLPI<ElementDetails>(`/Assets/${formattedType}/${id}`, {
                method: 'GET',
            });
        }

        if (!response) {
            throw new Error(`Détails de l'élément ${type} #${id} non trouvés`);
        }

        return {
            ...(response as ElementDetails),
            itemtype: type // Conserve le type d'origine pour la cohérence UI
        };
    }

    /**
     * Récupère la liste globale des statuts d'actifs (Dropdown)
     */
    async getStatuses(): Promise<{ id: number, name: string }[]> {
        try {
            const data = await fetchGLPI<{ id: number, name: string }[]>('/Dropdowns/State', {
                method: 'GET',
            });
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error("Erreur lors de la récupération des statuts:", error);
            return [];
        }
    }

    /**
     * Récupère l'historique (logs) d'un élément
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async getLogs(id: number, type: string): Promise<any[]> {
        const typeLower = type.toLowerCase();
        const typeKeyUpper: Record<string, string> = { 'pdu': 'PDU', 'socket': 'Socket', 'software': 'Software', 'rack': 'Rack' };
        const endpoint = this.isLegacyType(type)
            ? `/${typeKeyUpper[typeLower] ?? (typeLower.charAt(0).toUpperCase() + typeLower.slice(1))}`
            : `/${type.charAt(0).toUpperCase() + type.slice(1).toLowerCase()}`;

        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const logs = await fetchGLPILegacy<any>(`${endpoint}/${id}/Log`, {
                method: 'GET'
            });
            console.log(`[IElementService] Logs reçus pour ${type} #${id}:`, logs);

            if (Array.isArray(logs)) {
                return logs;
            } else if (logs && typeof logs === 'object' && Object.keys(logs).length > 0) {
                return Object.values(logs);
            }
            return [];
        } catch (err) {
            console.error(`Erreur lors de la récupération des logs pour l'élément ${type} #${id}:`, err);
            return [];
        }
    }
}

export const elementService = new ElementService();