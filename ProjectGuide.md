# Guide d'Orientation Projet : Modernisation GLPI

Ce document sert de guide pour la prise en main du projet. Il détaille l'architecture, la structure du code et les choix techniques effectués pour la modernisation de l'interface et la gestion des coûts.

## 🏗️ Architecture Globale

Le projet est divisé en trois parties principales :
1.  **Frontend (React/Vite)** : Localisé dans le dossier `newapp`. C'est le cœur de l'interface utilisateur.
2.  **Backend (Spring Boot)** : Localisé dans le dossier `demo`. Il sert d'intermédiaire (middleware) entre le frontend et l'API GLPI.
3.  **Base de données (SQLite)** : Localisée dans `db/test.db`. Utilisée spécifiquement pour stocker les données de coûts personnalisées qui ne sont pas supportées nativement par GLPI ou qui nécessitent un traitement hybride.

---

## 📁 Structure du Frontend (`newapp/src`)

### 🎨 Design & Assets (`/assets`)
-   **`css/backoffice-global.css`** : Contient les variables du thème global (Tokens). C'est ici que sont définis les flous (glassmorphism), les gradients et les couleurs du thème clair/sombre.
-   **`css/`** : Autres fichiers CSS spécifiques au Dashboard, CRUD, etc.

### 🧩 Composants & Layouts
-   **`components/`** : Composants réutilisables comme `BackNavbar.tsx` (Sidebar sombre) et `FrontNavbar.tsx`.
-   **`layouts/`** : `BackOfficeLayout.tsx` définit la structure parente (Sidebar + Contenu) et applique la classe `.backoffice-theme` pour l'héritage des styles.

### 📄 Pages
-   **`backoffice/`** : Contient le Dashboard, la liste des tickets, et les formulaires d'administration.
-   **`frontoffice/`** : Contient le **Kanban board**, le formulaire de création de tickets et les vues spécifiques aux utilisateurs.

### ⚙️ Services (`/services`)
-   **`fetchGLPI.tsx`** : Utilitaire de base pour appeler l'API GLPI via le middleware.
-   **`fetchSqlite.ts`** : Utilitaire pour les appels vers la base SQLite (coûts).
-   **`DashboardService.tsx`** : Logique complexe d'agrégation des données GLPI + SQLite pour les statistiques.
-   **`ImportService.ts`** : Gestion massive de l'import de données (CSV -> GLPI API).

---

## 💡 Concepts Clés à Connaître

### 1. Thème Hybride (Glassmorphism)
L'interface utilise un thème **Clair** pour le contenu principal (`#fdfdfd`) et un thème **Sombre** pour la Sidebar.
-   **Classe CSS clé** : `.glass-effect` pour les cartes, `.bo-content` pour le padding standard des pages.
-   **Variables** : Utilisez `var(--bo-bg)`, `var(--bo-text)`, etc., pour garantir la compatibilité.

### 2. Gestion des Coûts (Hybride GLPI/SQLite)
C'est la fonctionnalité la plus spécifique du projet :
-   Les données "lourdes" (tickets, assets) viennent de **GLPI**.
-   Les **coûts** calculés (répartition par type d'item, pourcentages de réouverture) sont stockés et lus depuis **SQLite**.
-   **Point de vigilance** : Toujours vérifier la synchronisation entre l'ID du ticket GLPI et l'enregistrement correspondant dans SQLite.

### 3. Cycle de Vie du Ticket (Kanban)
Le Kanban board (`TicketKanbanPage.tsx`) gère des transitions d'états complexes :
-   Passage en "Clos" : Ouvre une modale de calcul de coût final.
-   **Réouverture** : Permet de revenir en arrière avec une pénalité de coût (configurée en %).

---

## 🧱 Cartographie Détaillée des Fonctionnalités

Voici le détail des fonctionnalités implémentées et leur emplacement exact dans le code source.

### 🏢 Back-Office (Administration & Analyse)

| Fonctionnalité | Emplacement (Page/Composant) | Service Associé | Description |
| :--- | :--- | :--- | :--- |
| **Dashboard Analytics** | `backoffice/DashboardPage.tsx` | `DashboardService.tsx` | Vue d'ensemble des statistiques (GLPI + SQLite). |
| **Gestion des Tickets** | `backoffice/TicketList.tsx` | `TicketService.tsx` | CRUD complet des tickets avec filtres avancés. |
| **Configuration Statuts** | `backoffice/StatutTicketList.tsx` | `DemoStatutTicketService.ts` | Personnalisation des libellés et couleurs des statuts. |
| **Import Massive** | `backoffice/ImportPage.tsx` | `ImportService.ts` | Import CSV pour Matériels, Tickets et Coûts. |
| **Maintenance Système** | `backoffice/MaintenancePage.tsx` | `MaintenanceService.ts` | Réinitialisation sécurisée de la base de données. |

### 🛠️ Front-Office (Portail Utilisateur)

| Fonctionnalité | Emplacement (Page/Composant) | Service Associé | Description |
| :--- | :--- | :--- | :--- |
| **Kanban Board** | `frontoffice/TicketKanbanPage.tsx` | `TicketService.tsx` | Gestion visuelle du workflow des tickets. |
| **Calcul des Coûts** | Modale dans `TicketKanbanPage.tsx` | `CoutTicketService.ts` | Calcul et validation des coûts lors de la clôture. |
| **Réouverture Ticket** | Logique dans `TicketKanbanPage.tsx` | `fetchSqlite.ts` | Réouverture avec malus (%) et suppression de coût. |
| **Création Ticket** | `frontoffice/TicketFormulaire.tsx` | `TicketService.tsx` | Formulaire avec association multiple d'assets. |
| **Inventaire Personnel** | `frontoffice/AssetList.tsx` | `IElementService.tsx` | Liste filtrable des équipements assignés. |

### 🧠 Cœur du Système (Core)

| Composant | Emplacement | Rôle |
| :--- | :--- | :--- |
| **Middleware API** | Dossier `demo/` (Java) | Proxy sécurisé pour l'API REST GLPI. |
| **Design System** | `assets/css/backoffice-global.css` | Définition des styles (Glassmorphism, Gradients). |
| **Sync SQLite** | `services/fetchSqlite.ts` | Connecteur pour les données de coûts spécifiques. |
| **Navigation** | `components/BackNavbar.tsx` | Gestion de la Sidebar et de la navigation responsive. |

---

## 🚀 Commandes Utiles

-   **Frontend** : `npm run dev` (dans `newapp`)
-   **Backend** : `mvn spring-boot:run` (dans `demo`)
-   **Database** : `sqlite3 test.db` (dans `db`)

## 🛠️ Pour Ajouter une Fonctionnalité
1.  **UI** : Créez votre page dans `pages/backoffice` ou `frontoffice`.
2.  **Service** : Si vous avez besoin de nouvelles données, créez un fichier `.ts` dans `services` en vous inspirant de `TicketService.tsx`.
3.  **Style** : Utilisez les classes prédéfinies dans `backoffice-global.css` pour maintenir la cohérence visuelle.
