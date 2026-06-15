Voici une documentation combinée sur l'utilisation des APIs GLPI (REST v2.3 et Legacy) et SQLite dans le projet, en suivant exactement le même style que ton modèle.

---

# GLPI & SQLite : Utilisation des services API

Ce guide explique comment interroger les données de GLPI (Tickets, Matériels) et gérer les données locales (Coûts, Statistiques) via SQLite.

---

# 1. Utiliser GLPI (API REST v2.3)

Le service `fetchGLPI` gère automatiquement l'authentification OAuth2 et le rafraîchissement du token.

## Lecture de données (GET)

```jsx
import { fetchGLPI } from "../services/fetchGLPI";

const loadTickets = async () => {
  // fetchGLPI ajoute automatiquement le préfixe /api.php/v2.3
  const tickets = await fetchGLPI("/Assistance/Ticket");
  console.log(tickets);
};
```

## Création / Modification

```jsx
const createTicket = async (name, content) => {
  const newTicket = await fetchGLPI("/Assistance/Ticket", {
    method: "POST",
    body: JSON.stringify({
      name: name,
      content: content
    })
  });
};
```

---

# 2. Utiliser GLPI Legacy (Certains objets)

Certains objets (comme les liaisons `Item_Ticket`) nécessitent l'ancienne API.

## Lier un matériel à un ticket

```jsx
import { fetchGLPILegacy } from "../services/fetchGLPI";

const linkItem = async (ticketId, itemId, type) => {
  await fetchGLPILegacy("/Item_Ticket", {
    method: "POST",
    body: JSON.stringify({
      input: {
        tickets_id: ticketId,
        items_id: itemId,
        itemtype: type // ex: 'Computer', 'Monitor'
      }
    })
  });
};
```

---

# 3. Utiliser SQLite (Données Locales)

Le service `fetchSqlite` communique avec le backend Spring Boot pour gérer la base SQLite.

## Récupérer les coûts locaux

```jsx
import { fetchSqlite } from "../services/fetchSqlite";

const getCouts = async () => {
  // fetchSqlite communique avec http://localhost:8080
  const couts = await fetchSqlite("/api/cout-ticket");
  return couts;
};
```

## Enregistrer un nouveau coût

```jsx
const saveCout = async (ticketId, valeur) => {
  await fetchSqlite("/api/cout-ticket", {
    method: "POST",
    body: JSON.stringify({
      glpi_id_ticket: ticketId,
      valeur: valeur
    })
  });
};
```

---

# 4. Cas concret : Enrichir GLPI avec SQLite

Récupérer un ticket GLPI et lui ajouter son coût stocké en SQLite.

```jsx
import { fetchGLPI } from "../services/fetchGLPI";
import { fetchSqlite } from "../services/fetchSqlite";

const getTicketWithCost = async (id) => {
  // 1. Récupérer le ticket sur GLPI
  const ticket = await fetchGLPI(`/Assistance/Ticket/${id}`);

  // 2. Récupérer TOUS les coûts SQLite
  const allCosts = await fetchSqlite("/api/cout-ticket");

  // 3. Filtrer pour ce ticket
  const ticketCost = allCosts.find(c => c.glpi_id_ticket === id);

  // 4. Fusionner
  return {
    ...ticket,
    localCost: ticketCost?.valeur || 0
  };
};
```

---

# 5. Gérer le FormData (Upload d'images)

Pour envoyer des fichiers, ne pas mettre de `headers` manuellement, laisser le navigateur gérer le boundary.

```jsx
const uploadImage = async (file) => {
  const formData = new FormData();
  formData.append("uploadManifest", JSON.stringify({ name: "Mon Image" }));
  formData.append("filename[]", file);

  await fetchGLPI("/Document", {
    method: "POST",
    body: formData // Pas de JSON.stringify ici !
  });
};
```

---

# 6. Cas concret : Formulaire de création (GLPI)

Exemple d'un formulaire simple pour créer un ticket.

```jsx
import { useState } from "react";
import { fetchGLPI } from "../services/fetchGLPI";

function FormTicket() {
  const [ticket, setTicket] = useState({ name: "", content: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchGLPI("/Assistance/Ticket", {
        method: "POST",
        body: JSON.stringify(ticket)
      });
      alert("Ticket créé avec l'ID : " + res.id);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input 
        placeholder="Titre" 
        onChange={e => setTicket({...ticket, name: e.target.value})} 
      />
      <textarea 
        placeholder="Description" 
        onChange={e => setTicket({...ticket, content: e.target.value})} 
      />
      <button type="submit">Créer le ticket</button>
    </form>
  );
}
```

---

# 7. Cas concret : Formulaire de coût (SQLite)

Exemple pour enregistrer un coût local lié à un ticket GLPI.

```jsx
import { fetchSqlite } from "../services/fetchSqlite";

function FormCout({ ticketId }) {
  const [valeur, setValeur] = useState(0);

  const handleSave = async () => {
    await fetchSqlite("/api/cout-ticket", {
      method: "POST",
      body: JSON.stringify({
        glpi_id_ticket: ticketId,
        valeur: parseFloat(valeur)
      })
    });
    alert("Coût enregistré !");
  };

  return (
    <div>
      <input 
        type="number" 
        onChange={e => setValeur(e.target.value)} 
      />
      <button onClick={handleSave}>Enregistrer le coût</button>
    </div>
  );
}
```

---

# 8. Cas complexe : Création Mixte (Ticket + Coût)

On crée d'abord le ticket sur GLPI, on récupère son ID, puis on enregistre le coût en SQLite.

```jsx
const handleSubmitComplex = async (formData) => {
  // 1. Créer le ticket sur GLPI
  const newTicket = await fetchGLPI("/Assistance/Ticket", {
    method: "POST",
    body: JSON.stringify({
      name: formData.title,
      content: formData.desc
    })
  });

  // 2. Utiliser l'ID généré pour le coût SQLite
  if (newTicket.id) {
    await fetchSqlite("/api/cout-ticket", {
      method: "POST",
      body: JSON.stringify({
        glpi_id_ticket: newTicket.id,
        valeur: formData.prix
      })
    });
  }
};
```

---

# 9. Cas concret : Afficher dans un Tableau (GLPI)

Récupérer une liste de tickets et les afficher dans un tableau HTML/CSS.

```jsx
import { useEffect, useState } from "react";
import { fetchGLPI } from "../services/fetchGLPI";

function ListeTickets() {
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    fetchGLPI("/Assistance/Ticket").then(setTickets);
  }, []);

  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Titre</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {tickets.map(t => (
          <tr key={t.id}>
            <td>{t.id}</td>
            <td>{t.name}</td>
            <td>{t.date_creation}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

---

# 10. Cas concret : Tableau avec calculs (SQLite)

Afficher les coûts depuis SQLite avec une somme totale.

```jsx
import { fetchSqlite } from "../services/fetchSqlite";

function TableauCouts() {
  const [couts, setCouts] = useState([]);

  useEffect(() => {
    fetchSqlite("/api/cout-ticket").then(setCouts);
  }, []);

  const total = couts.reduce((sum, c) => sum + c.valeur, 0);

  return (
    <div>
      <h3>Total : {total} €</h3>
      <table>
        <tbody>
          {couts.map(c => (
            <tr key={c.id_cout}>
              <td>Ticket #{c.glpi_id_ticket}</td>
              <td>{c.valeur} €</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

# 11. Cas complexe : Tableau Mixte (GLPI + SQLite)

Afficher une liste de tickets GLPI et récupérer en parallèle le coût SQLite pour chaque ligne.

```jsx
import { useEffect, useState } from "react";
import { fetchGLPI } from "../services/fetchGLPI";
import { fetchSqlite } from "../services/fetchSqlite";

function ListeTicketsMixte() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const loadAll = async () => {
      // 1. Récupérer les deux sources
      const [tickets, allCosts] = await Promise.all([
        fetchGLPI("/Assistance/Ticket"),
        fetchSqlite("/api/cout-ticket")
      ]);

      // 2. Fusionner les données (MAP)
      const merged = tickets.map(t => {
        const cost = allCosts.find(c => c.glpi_id_ticket === t.id);
        return { ...t, localCost: cost?.valeur || 0 };
      });

      setData(merged);
    };

    loadAll();
  }, []);

  return (
    <table>
      <thead>
        <tr>
          <th>Ticket</th>
          <th>Coût Local (SQLite)</th>
        </tr>
      </thead>
      <tbody>
        {data.map(item => (
          <tr key={item.id}>
            <td>{item.name}</td>
            <td style={{ color: item.localCost > 100 ? 'red' : 'green' }}>
              {item.localCost} €
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

---

# 12. Cas concret : Filtrage côté Client

Filtrer une liste déjà chargée dans le state React sans refaire d'appel API.

```jsx
function ListeFiltrable({ tickets }) {
  const [recherche, setRecherche] = useState("");

  // On calcule la liste filtrée à chaque rendu
  const ticketsFiltres = tickets.filter(t => 
    t.name.toLowerCase().includes(recherche.toLowerCase())
  );

  return (
    <div>
      <input 
        placeholder="Rechercher un ticket..." 
        onChange={(e) => setRecherche(e.target.value)} 
      />
      <ul>
        {ticketsFiltres.map(t => <li key={t.id}>{t.name}</li>)}
      </ul>
    </div>
  );
}
```

---

# 13. Cas concret : Filtrage côté Serveur (GLPI)

Utiliser les paramètres d'URL pour demander à l'API GLPI de filtrer les résultats.

```jsx
const searchTickets = async (searchText) => {
  // GLPI V2 accepte des paramètres de recherche (selon la doc d'examen)
  // Exemple : /Assistance/Ticket?searchText=mon-titre
  const data = await fetchGLPI(`/Assistance/Ticket?name=${searchText}`);
  return data;
};

// Exemple complet avec bouton
function SearchBar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);

  const handleSearch = async () => {
    const data = await fetchGLPI(`/Assistance/Ticket?limit=20&name=${query}`);
    setResults(data);
  };

  return (
    <div>
      <input onChange={(e) => setQuery(e.target.value)} />
      <button onClick={handleSearch}>Filtrer l'API</button>
      {/* Affichage des résultats... */}
    </div>
  );
}
```

---

# Les lignes à mémoriser pour l'examen

### Importer les services
```jsx
import { fetchGLPI, fetchGLPILegacy } from "./services/fetchGLPI";
import { fetchSqlite } from "./services/fetchSqlite";
```

### Appel GLPI Standard (V2)
```jsx
const data = await fetchGLPI("/Endpoint"); 
// Pas besoin de mettre /api.php/v2.3
```

### Appel GLPI Legacy (Liaisons)
```jsx
const data = await fetchGLPILegacy("/Item_Ticket", {
  method: "POST",
  body: JSON.stringify({ input: { ... } }) // Toujours un objet 'input'
});
```

### Appel SQLite (Local)
```jsx
const data = await fetchSqlite("/api/votre-table");
```

### Typage TypeScript (Optionnel)
```jsx
const tickets = await fetchGLPI<Ticket[]>("/Assistance/Ticket");
```

### FormData (Files)
```jsx
// NE PAS UTILISER JSON.stringify(formData)
await fetchGLPI("/Document", { body: formData }); 
```

Avec cette fiche, tu as tous les outils pour manipuler à la fois la base de données centrale GLPI et la base SQLite locale pour les fonctionnalités spécifiques du projet.
