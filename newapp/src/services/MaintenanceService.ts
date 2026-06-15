import { fetchGLPI, fetchGLPILegacy, GLOBAL_TOKEN } from './fetchGLPI';

export interface GLPIResource {
  id: number;
  [key: string]: unknown;
}

export class MaintenanceService {
  /**
   * Decodes JWT token payload to retrieve the active user's ID ('sub' claim).
   */
  static getUserIdFromToken(token: string): number | null {
    try {
      if (!token) return null;
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) return null;
      const base64 = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
      const payloadJson = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const payload = JSON.parse(payloadJson) as { sub?: string };
      return payload.sub ? parseInt(payload.sub, 10) : null;
    } catch (e) {
      console.error("Erreur lors du décodage du token JWT:", e);
      return null;
    }
  }

  /**
   * Builds an entity tree and sorts the entities by depth descending (deepest first).
   * This is crucial to avoid SQL foreign key violations when deleting nested entities.
   */
  static sortEntitiesByDepth(entities: GLPIResource[]): GLPIResource[] {
    const entityMap = new Map<number, GLPIResource>();
    entities.forEach(e => entityMap.set(e.id, e));

    const getDepth = (id: number, visited = new Set<number>()): number => {
      if (id === 0) return 0;
      if (visited.has(id)) return 0; // Prevent infinite recursion
      visited.add(id);

      const entity = entityMap.get(id);
      if (!entity) return 0;

      // GLPI entities parent ID field can be 'entities_id' or 'parent_id'
      const parentId = entity.entities_id !== undefined ? entity.entities_id : (entity.parent_id !== undefined ? entity.parent_id : null);
      if (parentId === null || parentId === undefined || Number(parentId) === 0 || Number(parentId) === id) {
        return 1;
      }
      return 1 + getDepth(Number(parentId), visited);
    };

    return [...entities].sort((a, b) => {
      const depthA = getDepth(a.id);
      const depthB = getDepth(b.id);
      return depthB - depthA; // Descending depth (deepest first)
    });
  }

  private static CONCURRENCY_LIMIT = 5; // Safe concurrency limit for GLPI API requests

  /**
   * Clears a single GLPI REST API endpoint.
   */
  /**
   * Clears a single GLPI REST API endpoint by fetching all active and deleted resources
   * and purging them permanently.
   */
  static async clearEndpoint(
    endpoint: string,
    onProgress?: (current: number, total: number) => void
  ): Promise<void> {
    // 1. On force GLPI à retourner aussi les éléments masqués dans la corbeille (is_deleted = true)
    // et on élargit le range pour récupérer plus de 20 éléments d'un coup (pagination GLPI)
    const separator = endpoint.includes('?') ? '&' : '?';
    const cleanEndpoint = `${endpoint}${separator}get_deleted=true`;
    const finalUrl = cleanEndpoint.includes('range=') ? cleanEndpoint : `${cleanEndpoint}&range=0-500`;

    const response = await fetchGLPI<unknown>(finalUrl, { method: 'GET' });

    // Check if the response is an array of resources
    let items: GLPIResource[] = [];
    if (Array.isArray(response)) {
      items = response as GLPIResource[];
    } else if (response && typeof response === 'object') {
      const respObj = response as Record<string, unknown>;
      if (Array.isArray(respObj.data)) {
        items = respObj.data as GLPIResource[];
      } else if (respObj.id !== undefined) {
        items = [respObj as unknown as GLPIResource];
      }
    }

    if (items.length === 0) return;

    let idsToProcess = items.map(item => Number(item.id)).filter(id => !isNaN(id));

    // 2. Extraction propre du nom de la ressource (ex: "User" depuis "/Administration/User")
    const resourceName = endpoint.split('/').pop() || '';
    const currentUserId = this.getUserIdFromToken(GLOBAL_TOKEN);

    if (resourceName === 'User') {
      const protectedUserIds = [2, 3, 4, 5, 6]; // Comptes systèmes : glpi, post-only, tech, etc.
      if (currentUserId !== null) {
        protectedUserIds.push(currentUserId);
      }

      // Filtrer pour ne pas supprimer l'admin connecté ni les comptes systèmes internes
      idsToProcess = idsToProcess.filter(id => !protectedUserIds.includes(id));
    } else if (resourceName === 'Entity') {
      // Tri des entités par profondeur décroissante et exclusion de l'entité Racine (0)
      const sortedEntities = this.sortEntitiesByDepth(items);
      idsToProcess = sortedEntities
        .map(e => Number(e.id))
        .filter(id => id !== 0 && !isNaN(id));
    }

    if (idsToProcess.length === 0) return;

    let completed = 0;
    let index = 0;
    let hasError = false;
    let firstError: Error | null = null;

    const worker = async () => {
      while (index < idsToProcess.length && !hasError) {
        const currentIndex = index++;
        const id = idsToProcess[currentIndex];

        try {
          // DELETE avec force_purge=true pour une suppression physique en BDD
          console.log(`Suppression définitive de ${endpoint}/${id}`);
          await fetchGLPI(`${endpoint}/${id}?force=true`, {
            method: 'DELETE',
          });
        } catch (err: unknown) {
          hasError = true;
          firstError = new Error(`[${endpoint} ID ${id}] ${(err as Error).message || 'Erreur lors de la suppression'}`);
          break;
        }

        completed++;
        if (onProgress) {
          onProgress(completed, idsToProcess.length);
        }
      }
    };

    // Run delete requests concurrently up to the limit
    const workers = [];
    const limit = Math.min(this.CONCURRENCY_LIMIT, idsToProcess.length);
    for (let i = 0; i < limit; i++) {
      workers.push(worker());
    }

    await Promise.all(workers);

    if (hasError && firstError) {
      throw firstError;
    }
  }

  /**
   * Clears a single GLPI Legacy REST API endpoint by fetching all resources
   * and purging them permanently via the legacy API.
   * Used for item types not available in the modern v2.3 API (Enclosure, Rack, Cable, etc.).
   */
  static async clearLegacyEndpoint(
    endpoint: string,
    onProgress?: (current: number, total: number) => void
  ): Promise<void> {
    // Fetch all items via legacy API
    let items: GLPIResource[] = [];
    try {
      const response = await fetchGLPILegacy<unknown>(
        `${endpoint}?range=0-500&is_deleted=0`,
        { method: 'GET' }
      );
      if (Array.isArray(response)) {
        items = response as GLPIResource[];
      }
    } catch {
      // Endpoint may not exist or be empty
    }

    // Also fetch deleted items
    try {
      const deletedResponse = await fetchGLPILegacy<unknown>(
        `${endpoint}?range=0-500&is_deleted=1`,
        { method: 'GET' }
      );
      if (Array.isArray(deletedResponse)) {
        const deletedItems = deletedResponse as GLPIResource[];
        const existingIds = new Set(items.map(i => i.id));
        deletedItems.forEach(item => {
          if (!existingIds.has(item.id)) {
            items.push(item);
          }
        });
      }
    } catch {
      // Ignore - may not support is_deleted param
    }

    if (items.length === 0) return;

    const idsToProcess = items.map(item => Number(item.id)).filter(id => !isNaN(id) && id > 0);
    if (idsToProcess.length === 0) return;

    let completed = 0;
    let index = 0;
    const hasError = false;
    const firstError: Error | null = null;

    const worker = async () => {
      while (index < idsToProcess.length && !hasError) {
        const currentIndex = index++;
        const id = idsToProcess[currentIndex];

        try {
          console.log(`Suppression legacy de ${endpoint}/${id}`);
          await fetchGLPILegacy(`${endpoint}/${id}?force_purge=true`, {
            method: 'DELETE',
          });
        } catch (err: unknown) {
          // Continue on individual failures for legacy endpoints
          console.warn(`[Legacy] Échec suppression ${endpoint}/${id}:`, (err as Error).message);
        }

        completed++;
        if (onProgress) {
          onProgress(completed, idsToProcess.length);
        }
      }
    };

    const workers = [];
    const limit = Math.min(this.CONCURRENCY_LIMIT, idsToProcess.length);
    for (let i = 0; i < limit; i++) {
      workers.push(worker());
    }

    await Promise.all(workers);

    if (hasError && firstError) {
      throw firstError;
    }
  }
  /**
   * Loads reinitialization configuration endpoints
   */
  static async getReinitializationEndpoints(): Promise<string[]> {
    try {
      const response = await fetch('/src/config/reinitialization.txt');
      if (!response.ok) throw new Error("Fichier introuvable");
      const text = await response.text();
      return text
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#'));
    } catch {
      console.warn("Fichier de config /src/config/reinitialization.txt introuvable ou illisible, utilisation du fallback.");
      // Strict fallback order for GLPI
      return [
        '/Assistance/Ticket',
        '/Assistance/Problem',
        '/Assistance/Change',
        '/Tools/PlanningRecall',
        '/Project/Project',
        '/Management/Contract',
        '/Assets/Computer',
        '/Assets/Monitor',
        '/Assets/NetworkEquipment',
        '/Assets/Peripheral',
        '/Assets/Printer',
        '/Assets/Phone',
        '/Assets/Software',
        'legacy:/Pdu',
        'legacy:/Enclosure',
        'legacy:/Rack',
        'legacy:/PassiveDCEquipment',
        'legacy:/Cable',
        '/Assets/Socket',
        'legacy:/SoftwareLicense',
        'legacy:/Certificate',
        'legacy:/Appliance',
        '/Management/Document',
        '/Management/Supplier',
        '/Management/Budget',
        '/Dropdowns/Location',
        '/Administration/Group',
        '/Administration/User',
        '/Administration/Entity'
      ];
    }
  }

  /**
   * Resets database by sequentially purging endpoints
   */
  static async reinitialize(
    endpoints: string[],
    onProgress?: (msg: string, progress: number, type?: 'info' | 'success' | 'error') => void
  ): Promise<void> {
    const total = endpoints.length;

    for (let i = 0; i < total; i++) {
      const rawEndpoint = endpoints[i];
      const isLegacy = rawEndpoint.startsWith('legacy:');
      const endpoint = isLegacy ? rawEndpoint.replace('legacy:', '') : rawEndpoint;
      const label = isLegacy ? `${endpoint} (legacy)` : endpoint;

      if (onProgress) {
        onProgress(`Vider le point d'entrée ${label}...`, Math.round((i / total) * 100), 'info');
      }

      try {
        if (isLegacy) {
          await this.clearLegacyEndpoint(endpoint, (current, totalItems) => {
            if (onProgress) {
              onProgress(
                `Nettoyage de ${label} : ${current}/${totalItems}...`,
                Math.round(((i + (current / totalItems)) / total) * 100),
                'info'
              );
            }
          });
        } else {
          await this.clearEndpoint(endpoint, (current, totalItems) => {
            if (onProgress) {
              onProgress(
                `Nettoyage de ${label} : ${current}/${totalItems}...`,
                Math.round(((i + (current / totalItems)) / total) * 100),
                'info'
              );
            }
          });
        }

        if (onProgress) {
          onProgress(`Point d'entrée ${label} vidé avec succès`, Math.round(((i + 1) / total) * 100), 'success');
        }
      } catch (err: unknown) {
        console.error(`Erreur sur l'endpoint ${label}:`, err);
        if (onProgress) {
          onProgress(
            `Ignoré ou Erreur sur ${label} : ${(err as Error).message || 'Erreur de suppression'}`,
            Math.round(((i + 1) / total) * 100),
            'error'
          );
        }
      }
    }

    if (onProgress) {
      onProgress("Base de données réinitialisée !", 100, 'success');
    }
  }
}
