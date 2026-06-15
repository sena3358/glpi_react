const code = "EvalGLPI";

export class LoginBackoffice {
    static login(password: string) {
        if (password === code) {
            localStorage.setItem('is_backoffice_loged', "true")
            return {
                success: true,
                message: "Connexion reussit"
            }
        } else {
            return {
                success: false,
                message: "Connexion echouer Code incorrect"
            }
        }
    }

    static isAuthenticated(): boolean {
        return localStorage.getItem('is_backoffice_loged') !== null;
    }

    static logout() {
        localStorage.removeItem('is_backoffice_loged');
    }

}