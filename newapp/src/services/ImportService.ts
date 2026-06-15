/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchGLPI, fetchGLPILegacy } from './fetchGLPI';
import { MaintenanceService } from './MaintenanceService';
import importMapping from '../config/import_mapping_glpi.json';
import importValuesMapping from '../config/import_values_mapping.json';

// Service Imports
import { computerService } from './ComputerService';
import { monitorService } from './MonitorService';
import { printerService } from './PrinterService';
import { networkEquipmentService } from './NetworkEquipmentService';
import { locationService } from './LocationService';
import { userService } from './UserService';
import { ticketService } from './TicketService';
import type { Ticket, TicketStatus } from './TicketService';
import type { User } from './UserService';
import { stateService } from './StateService';
import { manufacturerService } from './ManufacturerService';
import { ticketCostService } from './TicketCostService';
import { documentService } from './DocumentService';
import type { Computer } from './ComputerService';
import type { Monitor } from './MonitorService';
import type { Printer } from './PrinterService';
import type { NetworkEquipment } from './NetworkEquipmentService';

export interface ImportLog {
    type: 'info' | 'success' | 'warning' | 'error';
    message: string;
    timestamp: string;
}

export interface ImportProgress {
    percentage: number;
    currentStep: string;
    logs: ImportLog[];
}

interface JSZipObject {
    name: string;
    dir: boolean;
    async(type: 'blob'): Promise<Blob>;
}

interface JSZipInstance {
    files: Record<string, JSZipObject>;
}

interface JSZipStatic {
    loadAsync(data: File): Promise<JSZipInstance>;
}

export class ImportService {
    // Memory Cache to bypass repeated GET requests
    private static cache = {
        locations: new Map<string, number>(),
        states: new Map<string, number>(),
        manufacturers: new Map<string, number>(),
        users: new Map<string, number>(),
        models: new Map<string, Map<string, number>>(), // itemtype -> Map<modelName, ID>
        items: new Map<string, { id: number; type: string }>(), // itemName -> {id, type}
        tickets: new Map<string, number>(), // Ref_Ticket (CSV) -> GLPI Ticket ID
    };

    // In-flight create requests to prevent duplicate concurrent creations.
    private static inFlight = {
        locations: new Map<string, Promise<number>>(),
        states: new Map<string, Promise<number>>(),
        manufacturers: new Map<string, Promise<number>>(),
        users: new Map<string, Promise<number>>(),
        models: new Map<string, Map<string, Promise<number>>>(),
    };

    private static logs: ImportLog[] = [];
    private static onProgressCallback?: (progress: ImportProgress) => void;
    private static currentStepText = '';
    private static totalOperations = 0;
    private static completedOperations = 0;

    /**
     * Resets import state and cache.
     */
    static resetState() {
        this.cache.locations.clear();
        this.cache.states.clear();
        this.cache.manufacturers.clear();
        this.cache.users.clear();
        this.cache.models.clear();
        this.cache.items.clear();
        this.cache.tickets.clear();
        this.inFlight.locations.clear();
        this.inFlight.states.clear();
        this.inFlight.manufacturers.clear();
        this.inFlight.users.clear();
        this.inFlight.models.clear();
        this.logs = [];
        this.completedOperations = 0;
        this.totalOperations = 0;
        this.currentStepText = '';
    }

    private static addLog(type: 'info' | 'success' | 'warning' | 'error', message: string) {
        const timestamp = new Date().toLocaleTimeString();
        const log: ImportLog = { type, message, timestamp };
        this.logs.push(log);
        console.log(`[ImportService] [${type.toUpperCase()}] ${message}`);
        this.notifyProgress();
    }

    private static notifyProgress() {
        if (this.onProgressCallback) {
            const percentage = this.totalOperations > 0
                ? Math.min(Math.round((this.completedOperations / this.totalOperations) * 100), 99)
                : 0;
            this.onProgressCallback({
                percentage,
                currentStep: this.currentStepText,
                logs: [...this.logs],
            });
        }
    }

    /**
     * Parses a single CSV row, respecting quoted values.
     */
    private static parseCSVRow(row: string): string[] {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < row.length; i++) {
            const char = row[i];
            if (char === '"') {
                if (inQuotes && row[i + 1] === '"') {
                    current += '"';
                    i++; // Skip next quote
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                result.push(result.length === 0 ? current : current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        result.push(current.trim());
        return result;
    }

    /**
     * Splits CSV text into parsed rows.
     */
    static parseCSV(text: string): string[][] {
        if (!text) return [];
        const lines = text.split(/\r?\n/);
        return lines
            .map(line => line.trim())
            .filter(line => line.length > 0)
            .map(line => this.parseCSVRow(line));
    }

    /**
     * Retrieves the mapped import value from JSON config if it exists, otherwise returns the raw CSV value.
     */
    private static getMappedValue(fileKey: string, column: string, csvValue: string): string {
        const mappingConfig = (importValuesMapping as any)[fileKey];
        if (mappingConfig && mappingConfig[column] && csvValue) {
            const match = mappingConfig[column].find((m: any) => m.valeur_csv.toLowerCase() === csvValue.trim().toLowerCase());
            if (match && match.valeur_import !== undefined) {
                return String(match.valeur_import);
            }
        }
        return csvValue ? csvValue.trim() : '';
    }

    /**
     * Validates a parsed CSV against the JSON configuration mapping.
     */
    static validateCSV(
        fileKey: 'fichier1' | 'fichier2' | 'fichier3',
        rows: string[][]
    ): { valid: boolean; errors: string[] } {
        const schema = importMapping[fileKey];
        if (!schema) {
            return { valid: false, errors: [`Schema de configuration manquant pour ${fileKey}`] };
        }

        const errors: string[] = [];
        if (rows.length === 0) {
            return { valid: false, errors: ['Le fichier est vide.'] };
        }

        const headers = rows[0];
        const expectedColumns = schema.columns;

        // Check if headers match the configuration (case-insensitive for safety)
        const missingColumns = expectedColumns.filter(
            col => !headers.some(h => h.trim().toLowerCase() === col.trim().toLowerCase())
        );

        if (missingColumns.length > 0) {
            errors.push(
                `Colonnes manquantes dans le fichier CSV : ${missingColumns.join(', ')} (Requis : ${expectedColumns.join(', ')})`
            );
            return { valid: false, errors };
        }

        // Map header index for ease of access
        const headerIndices: Record<string, number> = {};
        expectedColumns.forEach(col => {
            headerIndices[col] = headers.findIndex(h => h.trim().toLowerCase() === col.trim().toLowerCase());
        });

        // Build unique-value trackers for columns declared as unique in the schema
        const uniqueSchema = (schema as any).unique as Record<string, boolean> | undefined;
        const uniqueTrackers: Record<string, Map<string, number>> = {}; // col -> value -> first line number
        if (uniqueSchema) {
            expectedColumns.forEach(col => {
                if (uniqueSchema[col]) {
                    uniqueTrackers[col] = new Map<string, number>();
                }
            });
        }

        // Validate data rows
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];

            // Skip empty rows
            if (row.length === 0 || (row.length === 1 && !row[0])) {
                continue;
            }

            expectedColumns.forEach(col => {
                const index = headerIndices[col];
                const value = row[index]?.trim();
                const isNullable = schema.nullable[col as keyof typeof schema.nullable] ?? true;
                const expectedType = schema.types[col as keyof typeof schema.types];

                // Check nullability
                if (!isNullable && (!value || value === '')) {
                    errors.push(`Ligne ${i + 1} : Le champ "${col}" ne peut pas être vide.`);
                    return;
                }

                // If value exists, check type
                if (value && value !== '') {
                    if (expectedType === 'number') {
                        // Replace comma with dot for decimal values if needed
                        const cleanVal = value.replace(',', '.');
                        if (isNaN(Number(cleanVal))) {
                            errors.push(`Ligne ${i + 1} : Le champ "${col}" avec la valeur "${value}" doit être un nombre valide.`);
                        }
                    } else if (expectedType === 'date') {
                        // Accept DD/MM/YYYY or YYYY-MM-DD
                        const dateRegex = /^(\d{2}\/\d{2}\/\d{4})|(\d{4}-\d{2}-\d{2})$/;
                        if (!dateRegex.test(value)) {
                            errors.push(`Ligne ${i + 1} : Le champ "${col}" avec la valeur "${value}" doit être une date valide au format DD/MM/YYYY ou YYYY-MM-DD.`);
                        }
                    }

                    // Check value mapping compliance
                    const mappingConfig = (importValuesMapping as any)[fileKey];
                    if (mappingConfig && mappingConfig[col]) {
                        const allowedValues = mappingConfig[col].map((m: any) => m.valeur_csv.toLowerCase());
                        if (!allowedValues.includes(value.toLowerCase())) {
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            const validList = mappingConfig[col].map((m: any) => m.valeur_csv).join(', ');
                            errors.push(`Ligne ${i + 1} : Le champ "${col}" a une valeur non reconnue "${value}". Valeurs autorisées : ${validList}.`);
                        }
                    }

                    // Check uniqueness constraint
                    if (uniqueTrackers[col]) {
                        const normalizedValue = value.toLowerCase();
                        if (uniqueTrackers[col].has(normalizedValue)) {
                            const firstLine = uniqueTrackers[col].get(normalizedValue)!;
                            errors.push(`Ligne ${i + 1} : Doublon détecté sur le champ "${col}" — la valeur "${value}" est déjà présente à la ligne ${firstLine}. Ce champ doit être unique.`);
                        } else {
                            uniqueTrackers[col].set(normalizedValue, i + 1);
                        }
                    }
                }
            });

            // Limit errors to prevent console flooding
            if (errors.length >= 20) {
                errors.push("Trop d'erreurs de validation trouvées, arrêt de la vérification.");
                break;
            }
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    /**
     * Preloads existing entities from GLPI to warm up the cache.
     */
    private static async preloadCache() {
        this.currentStepText = 'Préchauffage du cache GLPI...';
        this.addLog('info', 'Pré-chargement des entités existantes pour optimiser la vitesse...');

        try {
            // Preload locations using LocationService
            const locations = await locationService.getAllLocations().catch(() => []);
            locations.forEach(l => {
                if (l.id && l.name) this.cache.locations.set(l.name.trim().toLowerCase(), Number(l.id));
            });
            this.addLog('info', `${this.cache.locations.size} localisations chargés.`);

            // Preload states using StateService
            const states = await stateService.getAllStates().catch(() => []);
            states.forEach(s => {
                if (s.id && s.name) this.cache.states.set(s.name.trim().toLowerCase(), Number(s.id));
            });
            this.addLog('info', `${this.cache.states.size} statuts d'actifs chargés.`);

            // Preload manufacturers using ManufacturerService
            const manufacturers = await manufacturerService.getAllManufacturers().catch(() => []);
            manufacturers.forEach(m => {
                if (m.id && m.name) this.cache.manufacturers.set(m.name.trim().toLowerCase(), Number(m.id));
            });
            this.addLog('info', `${this.cache.manufacturers.size} fabricants chargés.`);

            // Preload users using UserService
            const users = await userService.getAllUsers().catch(() => []);
            users.forEach(u => {
                if (u.id) {
                    if (u.username) this.cache.users.set(u.username.trim().toLowerCase(), Number(u.id));
                    const fullName = `${u.realname || ''} ${u.firstname || ''}`.trim();
                    if (fullName) this.cache.users.set(fullName.toLowerCase(), Number(u.id));
                    if (u.realname) this.cache.users.set(u.realname.trim().toLowerCase(), Number(u.id));
                }
            });
            this.addLog('info', `${this.cache.users.size} utilisateurs chargés.`);
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : String(err);
            this.addLog('warning', `Impossible de précharger tous les éléments du cache: ${errMsg}`);
        }
    }

    /**
     * Retrieves or creates a location dynamically using LocationService.
     */
    private static async getOrCreateLocation(name: string): Promise<number> {
        const trimmed = name.trim();
        const key = trimmed.toLowerCase();
        if (this.cache.locations.has(key)) {
            return this.cache.locations.get(key)!;
        }

        const inFlight = this.inFlight.locations.get(key);
        if (inFlight) {
            return inFlight;
        }

        const createPromise = (async () => {
            try {
                const res = await locationService.createLocation({ name: trimmed });
                if (res && res.id) {
                    this.cache.locations.set(key, res.id);
                    return res.id;
                }
                throw new Error(`ID manquant`);
            } catch (err: unknown) {
                const errMsg = err instanceof Error ? err.message : String(err);
                this.addLog('error', `Erreur création localisation "${trimmed}": ${errMsg}`);
                throw err;
            } finally {
                this.inFlight.locations.delete(key);
            }
        })();

        this.inFlight.locations.set(key, createPromise);
        return createPromise;
    }

    /**
     * Retrieves or creates a status state dynamically using StateService.
     */
    private static async getOrCreateState(name: string): Promise<number> {
        const trimmed = name.trim();
        const key = trimmed.toLowerCase();
        if (this.cache.states.has(key)) {
            return this.cache.states.get(key)!;
        }

        const inFlight = this.inFlight.states.get(key);
        if (inFlight) {
            return inFlight;
        }

        const createPromise = (async () => {
            try {
                const res = await stateService.createState({ name: trimmed });
                if (res && res.id) {
                    this.cache.states.set(key, res.id);
                    return res.id;
                }
                throw new Error(`ID manquant`);
            } catch (err: unknown) {
                const errMsg = err instanceof Error ? err.message : String(err);
                this.addLog('error', `Erreur création statut "${trimmed}": ${errMsg}`);
                throw err;
            } finally {
                this.inFlight.states.delete(key);
            }
        })();

        this.inFlight.states.set(key, createPromise);
        return createPromise;
    }

    /**
     * Retrieves or creates a manufacturer dynamically using ManufacturerService.
     */
    private static async getOrCreateManufacturer(name: string): Promise<number> {
        const trimmed = name.trim();
        const key = trimmed.toLowerCase();
        if (this.cache.manufacturers.has(key)) {
            return this.cache.manufacturers.get(key)!;
        }

        const inFlight = this.inFlight.manufacturers.get(key);
        if (inFlight) {
            return inFlight;
        }

        const createPromise = (async () => {
            try {
                const res = await manufacturerService.createManufacturer({ name: trimmed });
                if (res && res.id) {
                    this.cache.manufacturers.set(key, res.id);
                    return res.id;
                }
                throw new Error(`ID manquant`);
            } catch (err: unknown) {
                const errMsg = err instanceof Error ? err.message : String(err);
                this.addLog('error', `Erreur création fabricant "${trimmed}": ${errMsg}`);
                throw err;
            } finally {
                this.inFlight.manufacturers.delete(key);
            }
        })();

        this.inFlight.manufacturers.set(key, createPromise);
        return createPromise;
    }

    /**
     * Retrieves or creates a model dropdown for a specific itemtype using ModelService.
     */
    private static async getOrCreateModel(itemtype: string, modelName: string): Promise<number> {
        const lowerItemtype = itemtype.toLowerCase();

        // Mapping de chaque type CSV vers sa classe API GLPI réelle (modèle ou type de dropdown)
        // Source: documentation officielle GLPI REST API
        const itemtypeToApiClass: Record<string, string> = {
            'computer': 'ComputerModel',
            'monitor': 'MonitorModel',
            'printer': 'PrinterModel',
            'phone': 'PhoneModel',
            'networkequipment': 'NetworkEquipmentModel',
            'peripheral': 'PeripheralModel',
            'enclosure': 'EnclosureModel',
            'pdu': 'PDUModel',
            'passivedcequipment': 'PassiveDCEquipmentModel',
            'cable': 'CableType',
            'socket': 'SocketModel',
            'appliance': 'ApplianceType',
            'software': 'SoftwareCategory',
            'softwarelicense': 'SoftwareLicenseType',
            'certificate': 'CertificateType',
            'rack': 'RackModel',
        };

        const resolvedItemtype = itemtypeToApiClass[lowerItemtype];
        if (!resolvedItemtype) {
            // Type inconnu: pas de dictionnaire de modèle/type disponible
            return 0;
        }

        if (itemtype.toLowerCase() === "socket") {
            return 0;
        }

        const cacheKey = resolvedItemtype;

        if (!this.cache.models.has(cacheKey)) {
            this.cache.models.set(cacheKey, new Map<string, number>());
            this.inFlight.models.set(cacheKey, new Map<string, Promise<number>>());
            // Préchargement des modèles/types existants pour ce type
            try {
                let models = [];
                // Tous les endpoints de dropdown sont accessibles via l'API Legacy
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                models = await fetchGLPILegacy<any[]>(`/${cacheKey}`, { method: 'GET' }).catch(() => []);

                if (Array.isArray(models)) {
                    models.forEach(m => {
                        if (m.id && m.name) {
                            this.cache.models.get(cacheKey)!.set(m.name.trim().toLowerCase(), Number(m.id));
                        }
                    });
                }
            } catch {
                // Ignore les erreurs de préchargement
            }
        }

        const modelCache = this.cache.models.get(cacheKey)!;
        const modelInFlightCache = this.inFlight.models.get(cacheKey)!;
        const trimmed = modelName.trim();
        const key = trimmed.toLowerCase();
        if (modelCache.has(key)) {
            return modelCache.get(key)!;
        }

        const inFlight = modelInFlightCache.get(key);
        if (inFlight) {
            return inFlight;
        }

        const createPromise = (async () => {
            try {
                // Tous les dropdowns GLPI utilisent le même format d'insertion via Legacy API
                const res = await fetchGLPILegacy<{ id: number }>(`/${cacheKey}`, {
                    method: 'POST',
                    body: JSON.stringify({ input: { name: trimmed } })
                });

                if (res && res.id) {
                    modelCache.set(key, res.id);
                    return res.id;
                }
                throw new Error(`ID manquant`);
            } catch (err: unknown) {
                const errMsg = err instanceof Error ? err.message : String(err);
                this.addLog('error', `Erreur création dictionnaire "${trimmed}" pour ${cacheKey}: ${errMsg}`);
                throw err;
            } finally {
                modelInFlightCache.delete(key);
            }
        })();

        modelInFlightCache.set(key, createPromise);
        return createPromise;
    }

    /**
     * Retrieves or creates a user dynamically using UserService, linking to location if specified.
     */
    private static async getOrCreateUser(name: string, locationId?: number): Promise<number> {
        const trimmed = name.trim();
        const key = trimmed.toLowerCase();
        if (this.cache.users.has(key)) {
            return this.cache.users.get(key)!;
        }

        const parts = trimmed.split(/\s+/);
        const realname = parts[0] || 'Utilisateur';
        const firstname = parts.slice(1).join(' ') || '';
        const username = (realname.toLowerCase() + (firstname ? '_' + firstname.toLowerCase() : ''))
            .replace(/[^a-z0-9_]/g, '');

        const userPayload: Omit<User, 'id'> = {
            username,
            realname,
            firstname,
            password: 'Glpi_password123!',
            password2: 'Glpi_password123!',
            is_active: true,
        };
        if (locationId) {
            userPayload.location = locationId;
            userPayload.locations_id = locationId;
        }

        const inFlight = this.inFlight.users.get(key);
        if (inFlight) {
            return inFlight;
        }

        const createPromise = (async () => {
            try {
                const res = await userService.createUser(userPayload as User);
                if (res && res.id) {
                    this.cache.users.set(key, res.id);
                    this.cache.users.set(username.toLowerCase(), res.id);
                    return res.id;
                }
                throw new Error(`ID manquant`);
            } catch (err: unknown) {
                const errMsg = err instanceof Error ? err.message : String(err);
                this.addLog('error', `Erreur création utilisateur "${name}": ${errMsg}`);
                throw err;
            } finally {
                this.inFlight.users.delete(key);
            }
        })();

        this.inFlight.users.set(key, createPromise);
        return createPromise;
    }

    /**
     * Dynamic script loader for JSZip.
     */
    private static async loadJSZip(): Promise<JSZipStatic> {
        const currentWindow = window as unknown as { JSZip?: JSZipStatic };
        if (currentWindow.JSZip) {
            return currentWindow.JSZip;
        }
        return new Promise<JSZipStatic>((resolve, reject) => {
            this.addLog('info', "Téléchargement de la librairie JSZip pour le traitement des images...");
            const script = document.createElement("script");
            script.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
            script.onload = () => {
                this.addLog('success', "JSZip chargé avec succès.");
                if (currentWindow.JSZip) {
                    resolve(currentWindow.JSZip);
                } else {
                    reject(new Error("JSZip non trouvé sur window après chargement"));
                }
            };
            script.onerror = () => {
                this.addLog('error', "Échec du chargement de JSZip.");
                reject(new Error("Échec du chargement de JSZip"));
            };
            document.body.appendChild(script);
        });
    }

    /**
     * Core import runner orchestrating the execution.
     */
    static async executeImport(
        csv1Text: string,
        csv2Text: string,
        csv3Text: string,
        zipFile: File | null,
        onProgress: (progress: ImportProgress) => void
    ): Promise<boolean> {
        this.onProgressCallback = onProgress;
        this.resetState();

        this.addLog('info', 'Début de l\'importation globale GLPI...');

        // Parse CSVs
        const itemsRows = this.parseCSV(csv1Text);
        const ticketsRows = this.parseCSV(csv2Text);
        const costsRows = this.parseCSV(csv3Text);

        const itemsHeaders = itemsRows[0]?.map(h => h.toLowerCase()) || [];
        const ticketsHeaders = ticketsRows.length > 0 ? ticketsRows[0].map(h => h.toLowerCase()) : [];
        const costsHeaders = costsRows.length > 0 ? costsRows[0].map(h => h.toLowerCase()) : [];

        // Total steps computation for progress bar
        const totalItems = itemsRows.length - 1;
        const totalTickets = Math.max(0, ticketsRows.length - 1);
        const totalCosts = Math.max(0, costsRows.length - 1);

        this.totalOperations = totalItems + totalTickets + totalCosts;
        if (zipFile) {
            this.totalOperations += 10;
        }

        try {
            // Warm up local memory cache
            await this.preloadCache();

            // -------------------------------------------------------------
            // PHASE 1: Import CSV 1 (Matériels)
            // -------------------------------------------------------------
            this.currentStepText = 'Importation des matériels...';
            this.addLog('info', `Importation de ${totalItems} matériels...`);

            // Concurrency batch size
            const BATCH_SIZE = 5;
            for (let i = 1; i < itemsRows.length; i += BATCH_SIZE) {
                const batch = itemsRows.slice(i, i + BATCH_SIZE);
                await Promise.all(batch.map(async (row) => {
                    const dataObj: Record<string, string> = {};
                    itemsHeaders.forEach((header, index) => {
                        dataObj[header] = row[index] || '';
                    });

                    const name = dataObj['name'];
                    const itemtype = this.getMappedValue('fichier1', 'Item_Type', dataObj['item_type']);
                    if (!name || !itemtype) {
                        this.addLog('warning', `Ligne ignorée : Titre ou type d'équipement manquant.`);
                        this.completedOperations++;
                        this.notifyProgress();
                        return;
                    }

                    try {
                        // Cascading relationships using services
                        let locationId: number | undefined;
                        if (dataObj['location']) {
                            locationId = await this.getOrCreateLocation(dataObj['location']);
                        }

                        let statusId: number | undefined;
                        if (dataObj['status']) {
                            const mappedStatus = this.getMappedValue('fichier1', 'Status', dataObj['status']);
                            statusId = await this.getOrCreateState(mappedStatus);
                        }

                        let manufacturerId: number | undefined;
                        if (dataObj['manufacturer']) {
                            manufacturerId = await this.getOrCreateManufacturer(dataObj['manufacturer']);
                        }

                        let modelId: number | undefined;
                        if (dataObj['model']) {
                            modelId = await this.getOrCreateModel(itemtype, dataObj['model']);
                        }

                        let userId: number | undefined;
                        if (dataObj['user']) {
                            userId = await this.getOrCreateUser(dataObj['user'], locationId);
                        }

                        // Payload de base avec les deux formes de champs :
                        // - forme générique (user, location...) pour l'API Assets v2
                        // - forme FK suffixée (_id) pour l'API Legacy et les services natifs
                        const payload: Record<string, unknown> = {
                            name,
                            // Champs génériques (retournés par l'API en lecture)
                            location: locationId,
                            status: statusId,
                            manufacturer: manufacturerId,
                            model: modelId,
                            user: userId,
                            // Champs FK (utilisés par l'API en écriture) — critiques pour lier l'utilisateur
                            locations_id: locationId,
                            states_id: statusId,
                            manufacturers_id: manufacturerId,
                            users_id: userId,
                            is_deleted: false,
                        };

                        if (dataObj['inventory_number']) {
                            payload.otherserial = dataObj['inventory_number'];
                            payload.inventory_number = dataObj['inventory_number'];
                        }

                        // Create Asset via the correct Service
                        let res: { id?: number } | null = null;
                        const itemtypeLower = itemtype.toLowerCase();

                        // Mapping de chaque type CSV vers son endpoint Legacy et sa clé FK pour le modèle/type
                        // Source: documentation officielle GLPI REST API
                        const legacyTypeConfig: Record<string, { endpoint: string; modelKey: string }> = {
                            'pdu': { endpoint: '/PDU', modelKey: 'pdumodels_id' },
                            'enclosure': { endpoint: '/Enclosure', modelKey: 'enclosuremodels_id' },
                            'peripheral': { endpoint: '/Peripheral', modelKey: 'peripheralmodels_id' },
                            'passivedcequipment': { endpoint: '/PassiveDCEquipment', modelKey: 'passivedcequipmentmodels_id' },
                            'cable': { endpoint: '/Cable', modelKey: 'cabletypes_id' },
                            'rack': { endpoint: '/Rack', modelKey: 'rackmodels_id' },
                            'software': { endpoint: '/Software', modelKey: 'softwarecategories_id' },
                            'softwarelicense': { endpoint: '/SoftwareLicense', modelKey: 'softwarelicensetypes_id' },
                            'certificate': { endpoint: '/Certificate', modelKey: 'certificatetypes_id' },
                            'appliance': { endpoint: '/Appliance', modelKey: 'appliancetypes_id' },
                        };

                        const typeConfig = legacyTypeConfig[itemtypeLower];

                        // 2. Logique d'insertion native vs API Directe
                        if (itemtypeLower === 'computer') {
                            res = await computerService.createComputer(payload as Computer);
                        } else if (itemtypeLower === 'monitor') {
                            res = await monitorService.createMonitor(payload as Monitor);
                        } else if (itemtypeLower === 'printer') {
                            res = await printerService.createPrinter(payload as Printer);
                        } else if (itemtypeLower === 'networkequipment') {
                            res = await networkEquipmentService.createNetworkEquipment(payload as NetworkEquipment);
                        } else if (typeConfig) {
                            // Copie du payload (contient déjà tous les champs FK)
                            const apiPayload: Record<string, unknown> = { ...payload };
                            // Assignation de la clé FK correcte pour le modèle/type
                            if (modelId && modelId > 0) {
                                apiPayload[typeConfig.modelKey] = modelId;
                            }
                            // Supprimer les clés génériques non reconnues par l'API Legacy GLPI
                            delete apiPayload['model'];
                            delete apiPayload['models_id'];
                            delete apiPayload['location'];
                            delete apiPayload['status'];
                            delete apiPayload['manufacturer'];
                            delete apiPayload['user'];
                            res = await fetchGLPILegacy<{ id: number }>(typeConfig.endpoint, {
                                method: 'POST',
                                body: JSON.stringify({ input: apiPayload })
                            });
                        } else {
                            // Fallback API Assets v2 — le payload contient déjà tous les champs nécessaires
                            res = await fetchGLPI<{ id: number }>(`/Assets/${itemtype}`, {
                                method: 'POST',
                                body: JSON.stringify(payload)
                            });
                        }

                        if (res && res.id) {
                            this.cache.items.set(name.trim().toLowerCase(), { id: res.id, type: itemtype });
                            this.addLog('success', `Matériel "${name}" (${itemtype}) créé avec l'ID #${res.id}`);

                            // Force la mise à jour par PUT séparé pour les types Legacy (garantit toutes les FK)
                            if (typeConfig) {
                                try {
                                    const updatePayload: Record<string, unknown> = {
                                        id: res.id,
                                        locations_id: locationId || 0,
                                        states_id: statusId || 0,
                                        manufacturers_id: manufacturerId || 0,
                                        users_id: userId || 0,
                                    };
                                    if (modelId && modelId > 0) {
                                        updatePayload[typeConfig.modelKey] = modelId;
                                    }
                                    await fetchGLPILegacy(`${typeConfig.endpoint}/${res.id}`, {
                                        method: 'PUT',
                                        body: JSON.stringify({ input: updatePayload })
                                    });
                                    // this.addLog('info', `Relations forcées avec succès pour l'élément #${res.id} (${itemtype})`);
                                } catch (updateErr) {
                                    console.warn(`Échec de la liaison forcée des relations pour l'élément #${res.id}`, updateErr);
                                }
                            }

                        } else {
                            throw new Error('Réponse de création invalide de l\'API GLPI');
                        }
                    } catch (err: unknown) {
                        const errMsg = err instanceof Error ? err.message : String(err);
                        this.addLog('error', `Échec d'importation du matériel "${name}": ${errMsg}`);
                        throw err;
                    } finally {
                        this.completedOperations++;
                        this.notifyProgress();
                    }
                }));
            }

            // -------------------------------------------------------------
            // PHASE 2: Import CSV 2 (Tickets)
            // -------------------------------------------------------------
            if (totalTickets > 0) {
                this.currentStepText = 'Importation des tickets...';
                this.addLog('info', `Importation de ${totalTickets} tickets...`);

                const refTicketIndex = ticketsHeaders.indexOf('ref_ticket');
                const dateIndex = ticketsHeaders.indexOf('date');
                const heureIndex = ticketsHeaders.indexOf('heure');
                const typeIndex = ticketsHeaders.indexOf('type');
                const titreIndex = ticketsHeaders.indexOf('titre');
                const descIndex = ticketsHeaders.indexOf('description');
                const statusIndex = ticketsHeaders.indexOf('status');
                const priorityIndex = ticketsHeaders.indexOf('priority');
                const itemsIndex = ticketsHeaders.indexOf('items');

                for (let i = 1; i < ticketsRows.length; i += BATCH_SIZE) {
                    const batch = ticketsRows.slice(i, i + BATCH_SIZE);
                    await Promise.all(batch.map(async (row) => {
                        const refTicketRaw = row[refTicketIndex];
                        const title = row[titreIndex];
                        if (!refTicketRaw || !title) {
                            this.addLog('warning', 'Ticket ignoré : ID de référence ou Titre manquant.');
                            this.completedOperations++;
                            this.notifyProgress();
                            return;
                        }

                        const refTicket = refTicketRaw.trim();

                        try {
                            // Date formatting: DD/MM/YYYY + HH:MM -> YYYY-MM-DD HH:MM:00
                            let formattedDate = '';
                            if (row[dateIndex]) {
                                const dParts = row[dateIndex].split('/');
                                if (dParts.length === 3) {
                                    const day = dParts[0].padStart(2, '0');
                                    const month = dParts[1].padStart(2, '0');
                                    const year = dParts[2];
                                    formattedDate = `${year}-${month}-${day}`;
                                }
                            }
                            const timeStr = row[heureIndex] ? row[heureIndex].trim() : '00:00';
                            let finalDate = undefined;

                            if (formattedDate) {
                                // On extrait l'année, le mois et le jour
                                const parts = formattedDate.split('-');
                                const dateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                                const [hours, minutes] = timeStr.split(':').map(Number);

                                // On soustrait 1 heure pour compenser le décalage de GLPI
                                dateObj.setHours(hours - 1, minutes, 0);

                                const y = dateObj.getFullYear();
                                const m = String(dateObj.getMonth() + 1).padStart(2, '0');
                                const d = String(dateObj.getDate()).padStart(2, '0');
                                const h = String(dateObj.getHours()).padStart(2, '0');
                                const min = String(dateObj.getMinutes()).padStart(2, '0');

                                finalDate = `${y}-${m}-${d} ${h}:${min}:00`;
                            }

                            // Map type: Incident -> 1, Request -> 2
                            const typeRaw = row[typeIndex] ? row[typeIndex].toLowerCase() : '';
                            const mappedTypeStr = this.getMappedValue('fichier2', 'Type', row[typeIndex] || '');
                            const typeId = mappedTypeStr ? parseInt(mappedTypeStr, 10) : (typeRaw.includes('demande') || typeRaw.includes('request') ? 2 : 1);

                            // Map Status
                            const statusRaw = row[statusIndex] ? row[statusIndex].toLowerCase() : '';
                            const mappedStatusStr = this.getMappedValue('fichier2', 'Status', row[statusIndex] || '');
                            let statusId = 1;
                            if (mappedStatusStr) {
                                statusId = parseInt(mappedStatusStr, 10);
                            } else if (statusRaw.includes('assign') || statusRaw.includes('cours')) statusId = 2;
                            else if (statusRaw.includes('plan')) statusId = 3;
                            else if (statusRaw.includes('attente') || statusRaw.includes('pending')) statusId = 4;
                            else if (statusRaw.includes('solv') || statusRaw.includes('résolu')) statusId = 5;
                            else if (statusRaw.includes('clos') || statusRaw.includes('close')) statusId = 6;

                            // Map Priority
                            const priorityRaw = row[priorityIndex] ? row[priorityIndex].toLowerCase() : '';
                            const mappedPriorityStr = this.getMappedValue('fichier2', 'Priority', row[priorityIndex] || '');
                            let priorityId = 3;
                            if (mappedPriorityStr) {
                                priorityId = parseInt(mappedPriorityStr, 10);
                            } else if (priorityRaw.includes('tres basse') || priorityRaw.includes('very low')) priorityId = 1;
                            else if (priorityRaw.includes('basse') || priorityRaw.includes('low')) priorityId = 2;
                            else if (priorityRaw.includes('haute') || priorityRaw.includes('high')) priorityId = 4;
                            else if (priorityRaw.includes('tres haute') || priorityRaw.includes('very high')) priorityId = 5;
                            else if (priorityRaw.includes('majeure') || priorityRaw.includes('major')) priorityId = 6;

                            const ticketPayload: Partial<Ticket> = {
                                name: title,
                                content: row[descIndex] || 'Pas de description.',
                                type: typeId,
                                status: { id: statusId, name: '' } as TicketStatus,
                                priority: priorityId,
                            };

                            if (finalDate) {
                                ticketPayload.date = finalDate;
                            }

                            // Items resolution
                            const itemsRaw = row[itemsIndex];
                            if (itemsRaw) {
                                try {
                                    const itemNames = JSON.parse(itemsRaw.replace(/""/g, '"'));
                                    if (Array.isArray(itemNames) && itemNames.length > 0) {
                                        const itemsList: { items_id: number; itemtype: string }[] = [];
                                        let firstType = '';
                                        let firstId = 0;

                                        itemNames.forEach(name => {
                                            const lookup = this.cache.items.get(name.trim().toLowerCase());
                                            if (lookup) {
                                                itemsList.push({
                                                    items_id: lookup.id,
                                                    itemtype: lookup.type
                                                });

                                                if (!firstType) {
                                                    firstType = lookup.type;
                                                    firstId = lookup.id;
                                                }
                                            }
                                        });

                                        if (firstType) {
                                            ticketPayload.itemtype = firstType;
                                            ticketPayload.items_id = firstId;
                                            ticketPayload._items = itemsList;
                                            // console.log(`items: ${JSON.stringify(itemsList, null, 2)}`);
                                        }
                                    }
                                } catch {
                                    this.addLog('warning', `Impossible de parser la liaison d'actifs pour le ticket ${refTicketRaw}: ${itemsRaw}`);
                                }
                            }

                            // Create Ticket using TicketService
                            const res = await ticketService.createTicket(ticketPayload as Ticket);

                            if (res && res.id) {
                                this.cache.tickets.set(refTicket, res.id);
                                this.addLog('success', `Ticket Ref#${refTicket} créé dans GLPI avec l'ID #${res.id}`);
                            } else {
                                throw new Error('ID manquant');
                            }
                        } catch (err: unknown) {
                            const errMsg = err instanceof Error ? err.message : String(err);
                            this.addLog('error', `Échec d'importation du ticket Ref#${refTicketRaw}: ${errMsg}`);
                            throw err;
                        } finally {
                            this.completedOperations++;
                            this.notifyProgress();
                        }
                    }));
                }
            }

            // -------------------------------------------------------------
            // PHASE 3: Import CSV 3 (Ticket Costs)
            // -------------------------------------------------------------
            if (totalCosts > 0) {
                this.currentStepText = 'Liaison des coûts de tickets...';
                this.addLog('info', `Importation de ${totalCosts} lignes de coûts...`);

                const numTicketIdx = costsHeaders.indexOf('num_ticket');
                const durationIdx = costsHeaders.indexOf('duration_second');
                const timeCostIdx = costsHeaders.indexOf('time_cost');
                const fixedCostIdx = costsHeaders.indexOf('fixed_cost');

                for (let i = 1; i < costsRows.length; i += BATCH_SIZE) {
                    const batch = costsRows.slice(i, i + BATCH_SIZE);
                    await Promise.all(batch.map(async (row) => {
                        const numTicketRaw = row[numTicketIdx];
                        if (!numTicketRaw) {
                            this.completedOperations++;
                            this.notifyProgress();
                            return;
                        }

                        const refTicket = numTicketRaw.trim(); // Exemple : "TK-001"
                        const ticketId = this.cache.tickets.get(refTicket);

                        if (!ticketId) {
                            this.addLog('warning', `Coût ignoré: Ticket de référence Ref#${refTicket} non trouvé.`);
                            this.completedOperations++;
                            this.notifyProgress();
                            return;
                        }

                        try {
                            const duration = parseFloat((row[durationIdx] || '0').replace(',', '.'));
                            const timeCost = parseFloat((row[timeCostIdx] || '0').replace(',', '.'));
                            const fixedCost = parseFloat((row[fixedCostIdx] || '0').replace(',', '.'));

                            const costPayload = {
                                tickets_id: ticketId,
                                duration: duration,
                                cost_time: timeCost,
                                cost_fixed: fixedCost,
                                name: "Import automatique"
                            };

                            const res = await ticketCostService.createTicketCost(ticketId, costPayload);

                            if (res && res.id) {
                                this.addLog('success', `Coût ID #${res.id} associé au Ticket GLPI #${ticketId}`);
                            } else {
                                throw new Error('ID manquant');
                            }
                        } catch (err: unknown) {
                            const errMsg = err instanceof Error ? err.message : String(err);
                            this.addLog('error', `Échec d'association du coût au Ticket GLPI #${ticketId}: ${errMsg}`);
                            throw err;
                        } finally {
                            this.completedOperations++;
                            this.notifyProgress();
                        }
                    }));
                }
            }

            // -------------------------------------------------------------
            // PHASE 4: Processing ZIP (Images)
            // -------------------------------------------------------------
            if (zipFile) {
                this.currentStepText = 'Liaison des images...';
                this.addLog('info', 'Extraction et téléversement des images...');

                const JSZipLib = await this.loadJSZip();
                const zip = await JSZipLib.loadAsync(zipFile);
                const files = Object.values(zip.files) as JSZipObject[];

                const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
                const imageFiles = files.filter((f) => {
                    const extIdx = f.name.lastIndexOf('.');
                    if (extIdx === -1) return false;
                    const ext = f.name.slice(extIdx).toLowerCase();
                    return imageExtensions.includes(ext);
                });

                this.addLog('info', `${imageFiles.length} fichiers image détectés dans l'archive ZIP.`);

                for (let i = 0; i < imageFiles.length; i++) {
                    const file = imageFiles[i];
                    const extIdx = file.name.lastIndexOf('.');
                    const ext = file.name.slice(extIdx).toLowerCase();
                    const itemName = file.name.split('/').pop()?.replace(ext, '') || '';
                    const asset = this.cache.items.get(itemName.trim().toLowerCase());

                    if (!asset) {
                        this.addLog('warning', `Image "${file.name}" ignorée: Aucun matériel importé sous le nom "${itemName}".`);
                        continue;
                    }

                    try {
                        this.addLog('info', `Traitement de l'image "${file.name}"...`);

                        const blob = await file.async('blob');
                        const fileName = file.name.split('/').pop()!;

                        const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
                        const mimeType = ext === '.png' ? 'image/png' : (ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/octet-stream');

                        let finalBlob: Blob = blob;
                        let finalMimeType = mimeType;
                        let finalFileName = fileName;

                        if (mimeType !== 'image/jpeg') {
                            const img = new Image();
                            const objectUrl = URL.createObjectURL(blob);
                            const conversionPromise = new Promise<Blob>((resolve, reject) => {
                                img.onload = () => {
                                    try {
                                        const canvas = document.createElement('canvas');
                                        canvas.width = img.width;
                                        canvas.height = img.height;
                                        const ctx = canvas.getContext('2d');
                                        if (!ctx) throw new Error('Canvas 2D context not available');
                                        // Remplir le fond en blanc pour éviter que la transparence (PNG/GIF) ne devienne noire
                                        ctx.fillStyle = '#FFFFFF';
                                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                                        ctx.drawImage(img, 0, 0);
                                        canvas.toBlob((jpegBlob) => {
                                            if (!jpegBlob) {
                                                reject(new Error('Conversion to JPEG failed'));
                                            } else {
                                                resolve(jpegBlob);
                                            }
                                        }, 'image/jpeg', 0.8);
                                    } catch (e) {
                                        reject(e);
                                    } finally {
                                        URL.revokeObjectURL(objectUrl);
                                    }
                                };
                                img.onerror = () => {
                                    URL.revokeObjectURL(objectUrl);
                                    reject(new Error('Failed to load image for conversion'));
                                };
                                img.src = objectUrl;
                            });
                            finalBlob = await conversionPromise;
                            finalMimeType = 'image/jpeg';
                            finalFileName = fileName.replace(/\.[^.]+$/, '.jpg');
                        }

                        const fileObj = new File([finalBlob], finalFileName, { type: finalMimeType });
                        const formData = new FormData();
                        formData.append('filename[]', fileObj, finalFileName);
                        const uploadManifest = {
                            input: {
                                name: finalFileName
                            }
                        };
                        formData.append('uploadManifest', JSON.stringify(uploadManifest));

                        const docRes = await documentService.uploadDocument(formData);
                        console.log("Réponse de l'upload :", docRes);

                        if (docRes && docRes.id) {
                            this.addLog('success', `Document image "${fileName}" téléversé avec succès via API (ID #${docRes.id})`);

                            try {
                                this.addLog('info', `Association de l'image #${docRes.id} avec le matériel "${itemName}" (ID #${asset.id})...`);

                                await documentService.linkDocument({
                                    documents_id: docRes.id,
                                    items_id: asset.id,
                                    itemtype: asset.type
                                });

                                this.addLog('success', `Liaison validée en base de données pour "${itemName}".`);
                            } catch (linkErr) {
                                const linkErrMsg = linkErr instanceof Error ? linkErr.message : String(linkErr);
                                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                                const timestamp = new Date().toLocaleTimeString();
                                this.addLog('error', `Échec de l'association de l'image au matériel: ${linkErrMsg}`);
                            }

                        } else {
                            throw new Error('Échec du téléversement (aucune ID reçue).');
                        }
                    } catch (err: unknown) {
                        const errMsg = err instanceof Error ? err.message : String(err);
                        this.addLog('error', `Échec du traitement de l'image "${file.name}": ${errMsg}`);
                    }
                }
            }

            this.completedOperations = this.totalOperations;
            this.currentStepText = 'Importation terminée avec succès !';
            this.addLog('success', 'Importation terminée. Félicitations !');
            this.notifyProgress();
            return true;

        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : String(err);
            this.currentStepText = 'Erreur critique rencontrée !';
            this.addLog('error', `CRITIQUE: L'importation s'est arrêtée suite à une erreur fatale: ${errMsg}`);
            this.notifyProgress();
            return false;
        }
    }

    /**
     * Executes db rollback in case of import failure.
     */
    static async executeRollback(onProgress: (msg: string, progress: number, type?: 'info' | 'success' | 'error') => void) {
        this.addLog('info', 'Déclenchement de la réinitialisation de sécurité de la base de données (Rollback)...');
        const endpoints = await MaintenanceService.getReinitializationEndpoints();
        await MaintenanceService.reinitialize(endpoints, onProgress);
    }
}