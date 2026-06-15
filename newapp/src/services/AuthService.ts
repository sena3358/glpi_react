export interface SessionResponse {
    session_token: string;
}

export class AuthService {
    private static sessionToken: string | null = null;
    private static appToken: string = ''; // Define if needed

    /**
     * Initialise la session GLPI avec un user_token (car le login classique est désactivé)
     */
    static async loginWithUserToken(userToken: string, appToken: string = '', baseUrl: string = ''): Promise<string> {
        try {
            const headers: Record<string, string> = {
                'Authorization': `user_token ${userToken}`,
                'Content-Type': 'application/json'
            };
            
            if (appToken) {
                headers['App-Token'] = appToken;
            }

            const response = await fetch(`${baseUrl}/apirest.php/initSession`, {
                method: 'GET',
                headers
            });

            if (!response.ok) {
                throw new Error(`Erreur d'authentification GLPI: ${response.statusText}`);
            }

            const data: SessionResponse = await response.json();
            
            // Stockage du jeton en mémoire
            this.sessionToken = data.session_token;
            
            console.log("[AuthService] Session GLPI Legacy initialisée avec succès.");
            return data.session_token;
        } catch (error) {
            console.error("[AuthService] Échec du login legacy :", error);
            throw error;
        }
    }

    /**
     * Récupère le jeton actuellement stocké
     */
    static getSessionToken(): string | null {
        return this.sessionToken;
    }
}
