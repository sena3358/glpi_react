Voici une documentation sur comment créer un Kanban en React, en suivant exactement le même style que ton modèle.

---

# Kanban : Tableau de bord avec drag & drop

Un Kanban permet de visualiser et déplacer des tickets (ou tâches) entre différentes colonnes représentant des statuts. Très utile pour un suivi d'incidents ou de projets.

---

# 1. Structure de base

## Composant principal

```jsx
import { useState } from "react";

function Kanban() {

  // Colonnes (statuts)
  const [columns, setColumns] = useState([
    { id: 1, name: "À faire", color: "#fef3c7" },
    { id: 2, name: "En cours", color: "#dbeafe" },
    { id: 3, name: "Terminé", color: "#dcfce7" }
  ]);

  // Tickets (cartes)
  const [tickets, setTickets] = useState([
    { id: 1, title: "Bug connexion", statusId: 1 },
    { id: 2, title: "Ajouter formulaire", statusId: 1 },
    { id: 3, title: "Tests unitaires", statusId: 2 }
  ]);

  return (
    <div className="kanban-board">
      {columns.map(column => (
        <div key={column.id} className="kanban-column">
          <h3>{column.name}</h3>
          
          {tickets
            .filter(t => t.statusId === column.id)
            .map(ticket => (
              <div key={ticket.id} className="ticket-card">
                {ticket.title}
              </div>
            ))}
        </div>
      ))}
    </div>
  );
}
```

## CSS de base

```css
.kanban-board {
  display: flex;
  gap: 20px;
  padding: 20px;
}

.kanban-column {
  flex: 1;
  min-width: 250px;
  padding: 16px;
  border-radius: 12px;
  background: #f8fafc;
}

.ticket-card {
  background: white;
  padding: 12px;
  margin-bottom: 8px;
  border-radius: 8px;
  cursor: grab;
}
```

---

# 2. Rendre les cartes draggables

```jsx
const [draggedTicket, setDraggedTicket] = useState(null);

const handleDragStart = (ticket) => {
  setDraggedTicket(ticket);
};

// Dans le JSX
<div
  key={ticket.id}
  className="ticket-card"
  draggable
  onDragStart={() => handleDragStart(ticket)}
>
  {ticket.title}
</div>
```

---

# 3. Permettre le drop sur les colonnes

```jsx
const handleDragOver = (e) => {
  e.preventDefault(); // Obligatoire pour autoriser le drop
};

const handleDrop = (e, targetStatusId) => {
  e.preventDefault();
  
  if (!draggedTicket) return;
  
  // Mettre à jour le statut du ticket
  setTickets(tickets.map(ticket =>
    ticket.id === draggedTicket.id
      ? { ...ticket, statusId: targetStatusId }
      : ticket
  ));
  
  setDraggedTicket(null);
};

// Dans chaque colonne
<div
  className="kanban-column"
  onDragOver={handleDragOver}
  onDrop={(e) => handleDrop(e, column.id)}
>
```

---

# 4. Version complète avec chargement API

## États principaux

```jsx
const [statuts, setStatuts] = useState([]);
const [tickets, setTickets] = useState([]);
const [loading, setLoading] = useState(true);
const [draggedTicket, setDraggedTicket] = useState(null);
```

## Chargement des données

```jsx
const loadData = async () => {
  setLoading(true);
  try {
    const [fetchedStatuts, fetchedTickets] = await Promise.all([
      statutService.getAll(),
      ticketService.getAll()
    ]);
    setStatuts(fetchedStatuts);
    setTickets(fetchedTickets);
  } catch (error) {
    console.error("Erreur:", error);
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  loadData();
}, []);
```

---

# 5. Mise à jour du statut vers API

```jsx
const updateTicketStatus = async (ticketId, newStatusId) => {
  try {
    await ticketService.update(ticketId, {
      statusId: newStatusId
    });
    
    // Recharger ou mettre à jour localement
    await loadData();
    
  } catch (error) {
    alert("Erreur lors de la mise à jour");
  }
};

const handleDrop = (e, targetStatusId) => {
  e.preventDefault();
  if (!draggedTicket) return;
  
  const currentStatusId = draggedTicket.statusId;
  
  if (currentStatusId !== targetStatusId) {
    updateTicketStatus(draggedTicket.id, targetStatusId);
  }
  
  setDraggedTicket(null);
};
```

---

# 6. Modal de confirmation pour clôture

```jsx
const [solutionModalOpen, setSolutionModalOpen] = useState(false);
const [pendingTicket, setPendingTicket] = useState(null);
const [solutionText, setSolutionText] = useState("");

const handleDrop = (e, targetStatusId) => {
  e.preventDefault();
  if (!draggedTicket) return;
  
  // Si on veut fermer le ticket (statut = "Terminé")
  if (targetStatusId === 3) { // 3 = Terminé
    setPendingTicket(draggedTicket);
    setSolutionModalOpen(true);
  } else {
    updateTicketStatus(draggedTicket.id, targetStatusId);
  }
  
  setDraggedTicket(null);
};

const submitSolution = async () => {
  if (pendingTicket) {
    await ticketService.closeTicket(
      pendingTicket.id,
      solutionText
    );
    await loadData();
    setSolutionModalOpen(false);
    setSolutionText("");
    setPendingTicket(null);
  }
};
```

## Modal

```jsx
{solutionModalOpen && (
  <div className="modal-backdrop">
    <div className="modal">
      <h3>Clôture du ticket</h3>
      <textarea
        rows={5}
        value={solutionText}
        onChange={(e) => setSolutionText(e.target.value)}
        placeholder="Décrivez la solution..."
      />
      <div className="modal-buttons">
        <button onClick={() => setSolutionModalOpen(false)}>
          Annuler
        </button>
        <button onClick={submitSolution}>
          Valider
        </button>
      </div>
    </div>
  </div>
)}
```

---

# 7. Modal d'assignation d'utilisateur

```jsx
const [assignModalOpen, setAssignModalOpen] = useState(false);
const [users, setUsers] = useState([]);
const [selectedUserId, setSelectedUserId] = useState("");
const [pendingAssign, setPendingAssign] = useState(null);

const handleDrop = (e, targetStatusId) => {
  e.preventDefault();
  if (!draggedTicket) return;
  
  // Si "En cours" → demander un technicien
  if (targetStatusId === 2) {
    setPendingAssign({
      ticketId: draggedTicket.id,
      currentTechId: draggedTicket.techId
    });
    setAssignModalOpen(true);
    loadUsers();
  }
  // ... autre logique
};

const submitAssign = async () => {
  await ticketService.assignTechnician(
    pendingAssign.ticketId,
    selectedUserId
  );
  await loadData();
  setAssignModalOpen(false);
};
```

---

# 8. Ajouter un ticket

```jsx
const [newTicketTitle, setNewTicketTitle] = useState("");
const [showAddForm, setShowAddForm] = useState(false);

const addTicket = async () => {
  const newTicket = {
    title: newTicketTitle,
    statusId: 1, // Première colonne
    content: ""
  };
  
  await ticketService.create(newTicket);
  await loadData();
  setNewTicketTitle("");
  setShowAddForm(false);
};

// Bouton dans la première colonne
{column.id === 1 && (
  <button onClick={() => setShowAddForm(true)}>
    + Ajouter un ticket
  </button>
)}
```

---

# 9. Afficher les détails au clic

```jsx
const [selectedTicket, setSelectedTicket] = useState(null);

// Dans la carte
<div
  onClick={() => setSelectedTicket(ticket)}
  className="ticket-card"
>

// Modal de détails
{selectedTicket && (
  <div className="modal-backdrop">
    <div className="modal details-modal">
      <h3>Ticket #{selectedTicket.id}</h3>
      <p><strong>Titre:</strong> {selectedTicket.title}</p>
      <p><strong>Statut:</strong> {selectedTicket.status}</p>
      <div>
        <strong>Description:</strong>
        <div>{stripHtml(selectedTicket.content)}</div>
      </div>
      <button onClick={() => setSelectedTicket(null)}>
        Fermer
      </button>
    </div>
  </div>
)}
```

## stripHtml helper

```jsx
const stripHtml = (html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || "";
};
```

---

# 10. CSS complet du Kanban

```css
.kanban-board {
  display: flex;
  gap: 24px;
  overflow-x: auto;
  padding: 24px;
}

.kanban-column {
  flex: 1;
  min-width: 300px;
  background: #f8fafc;
  border-radius: 12px;
  padding: 16px;
}

.column-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 3px solid;
}

.column-header h3 {
  margin: 0;
  font-size: 16px;
}

.ticket-count {
  background: #e2e8f0;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
}

.ticket-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
  cursor: grab;
  transition: box-shadow 0.2s;
}

.ticket-card:hover {
  box-shadow: 0 4px 6px rgba(0,0,0,0.05);
}

.ticket-card:active {
  cursor: grabbing;
}

.ticket-id {
  font-size: 11px;
  color: #64748b;
  margin-bottom: 4px;
}

.ticket-title {
  font-size: 14px;
  font-weight: 500;
}

.add-ticket-btn {
  width: 100%;
  background: white;
  border: 1px dashed #cbd5e1;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
}

.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: white;
  border-radius: 8px;
  padding: 24px;
  max-width: 500px;
  width: 90%;
}

.modal textarea {
  width: 100%;
  padding: 8px;
  margin: 16px 0;
  border-radius: 4px;
  border: 1px solid #ccc;
}
```

---

# Les lignes à mémoriser pour l'examen

### États principaux

```jsx
const [statuts, setStatuts] = useState([]);
const [tickets, setTickets] = useState([]);
const [draggedTicket, setDraggedTicket] = useState(null);
```

### Drag & Drop

```jsx
<div draggable onDragStart={() => handleDragStart(ticket)}>
<div onDragOver={(e) => e.preventDefault()} onDrop={(e) => handleDrop(e, statusId)}>
```

### Mise à jour locale

```jsx
setTickets(tickets.map(t =>
  t.id === draggedTicket.id
    ? { ...t, statusId: newId }
    : t
));
```

### Appel API après drop

```jsx
const handleDrop = (e, targetId) => {
  if (draggedTicket.statusId !== targetId) {
    updateStatus(draggedTicket.id, targetId);
  }
};
```

### Modal de confirmation

```jsx
const [modalOpen, setModalOpen] = useState(false);
const [pendingData, setPendingData] = useState(null);
```

### Filtre par colonne

```jsx
tickets.filter(t => t.statusId === column.id)
```

### Chargement parallèle

```jsx
const [statuts, tickets] = await Promise.all([
  service1.getAll(),
  service2.getAll()
]);
```

### Strip HTML

```jsx
const stripHtml = (html) => {
  return new DOMParser()
    .parseFromString(html, 'text/html')
    .body.textContent || "";
};
```

Avec cette fiche, tu peux réaliser un Kanban complet avec drag & drop, modals de confirmation, assignation d'utilisateurs, et synchronisation avec une API.