Voici une documentation sur `useNavigate` pour transférer des données d'une page à une autre, en suivant exactement le même style que ton modèle.

---

# useNavigate : Transférer des données entre pages

En React Router, `useNavigate` permet de naviguer vers une autre page ET de transmettre des données. Très utile après un formulaire pour afficher les données dans une autre vue.

---

# 1. Navigation simple

## Page d'envoi

```jsx
import { useNavigate } from "react-router-dom";

function Formulaire() {

  const navigate = useNavigate();

  const envoyer = () => {
    navigate("/profil");
  };

  return (
    <button onClick={envoyer}>
      Voir profil
    </button>
  );
}
```

## Page de réception

```jsx
function Profil() {

  return <h1>Profil</h1>;

}
```

---

# 2. Transférer avec `state`

Méthode officielle et la plus utilisée.

## Page d'envoi

```jsx
import { useNavigate } from "react-router-dom";

function Formulaire() {

  const navigate = useNavigate();

  const [nom, setNom] = useState("");

  const envoyer = () => {

    navigate("/profil", {
      state: { nom: nom }
    });

  };

  return (
    <>
      <input
        onChange={(e) =>
          setNom(e.target.value)
        }
      />

      <button onClick={envoyer}>
        Envoyer
      </button>
    </>
  );
}
```

## Page de réception

```jsx
import { useLocation } from "react-router-dom";

function Profil() {

  const location = useLocation();

  const nom = location.state?.nom;

  return (
    <h1>Bonjour {nom}</h1>
  );

}
```

Résultat affiché :

```
Bonjour Jean
```

---

# 3. Transférer un objet complet

## Page d'envoi

```jsx
const [user, setUser] = useState({
  nom: "Jean",
  age: 25,
  ville: "Tana"
});

const voirProfil = () => {

  navigate("/profil", {
    state: { user: user }
  });

};
```

## Page de réception

```jsx
function Profil() {

  const location = useLocation();

  const user = location.state?.user;

  return (
    <div>
      <p>Nom : {user?.nom}</p>
      <p>Age : {user?.age}</p>
      <p>Ville : {user?.ville}</p>
    </div>
  );

}
```

---

# 4. Transférer plusieurs données

## Page d'envoi

```jsx
const voirProfil = () => {

  navigate("/profil", {
    state: {
      nom: nom,
      age: age,
      email: email
    }
  });

};
```

## Page de réception

```jsx
function Profil() {

  const location = useLocation();

  const { nom, age, email } =
    location.state || {};

  return (
    <ul>
      <li>Nom : {nom}</li>
      <li>Age : {age}</li>
      <li>Email : {email}</li>
    </ul>
  );

}
```

---

# 5. Cas concret : formulaire → page de confirmation

## Étape 1 : Formulaire d'inscription

```jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Inscription() {

  const navigate = useNavigate();

  const [user, setUser] = useState({
    nom: "",
    email: ""
  });

  const handleChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    });
  };

  const submit = (e) => {
    e.preventDefault();

    navigate("/confirmation", {
      state: { utilisateur: user }
    });
  };

  return (
    <form onSubmit={submit}>
      <input
        name="nom"
        placeholder="Nom"
        onChange={handleChange}
      />

      <input
        name="email"
        placeholder="Email"
        onChange={handleChange}
      />

      <button type="submit">
        S'inscrire
      </button>
    </form>
  );

}
```

## Étape 2 : Page de confirmation

```jsx
import { useLocation } from "react-router-dom";

function Confirmation() {

  const location = useLocation();

  const user = location.state?.utilisateur;

  return (
    <div>
      <h1>Inscription confirmée</h1>
      <p>Merci {user?.nom}</p>
      <p>Un email a été envoyé à {user?.email}</p>
    </div>
  );

}
```

---

# 6. Gérer l'absence de données

Toujours utiliser `?.` ou `|| {}` pour éviter les erreurs.

## Sécurisé

```jsx
function Profil() {

  const location = useLocation();

  const nom = location.state?.nom;

  if (!nom) {
    return <p>Aucune donnée reçue</p>;
  }

  return <h1>{nom}</h1>;

}
```

Ou avec valeur par défaut :

```jsx
const nom = location.state?.nom || "Invité";
```

---

# 7. Navigation avec remplacement

Remplace l'historique (ne permet pas de revenir en arrière).

```jsx
navigate("/accueil", {
  state: { message: "Connecté" },
  replace: true
});
```

---

# 8. Retour à la page précédente

```jsx
function Details() {

  const navigate = useNavigate();

  return (
    <button onClick={() => navigate(-1)}>
      Retour
    </button>
  );

}
```

---

# 9. Navigation après une requête API

Cas très fréquent en examen.

```jsx
const submit = async (e) => {

  e.preventDefault();

  const response = await fetch(
    "http://localhost:8080/users",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(user)
    }
  );

  if (response.ok) {
    const savedUser = await response.json();

    navigate("/profil", {
      state: { user: savedUser }
    });
  }

};
```

---

# 10. Transférer et afficher dans un composant enfant

## Page parent

```jsx
function Parent() {

  const navigate = useNavigate();

  const envoyerAuFils = () => {
    navigate("/enfant", {
      state: { couleur: "rouge" }
    });
  };

  return <button onClick={envoyerAuFils}>
    Envoyer
  </button>;

}
```

## Composant enfant

```jsx
function Enfant() {

  const location = useLocation();

  const couleur = location.state?.couleur;

  return (
    <div style={{ color: couleur }}>
      Texte en {couleur}
    </div>
  );

}
```

---

# Les lignes à mémoriser pour l'examen

### Importer useNavigate

```jsx
import { useNavigate } from "react-router-dom";
```

### Importer useLocation (réception)

```jsx
import { useLocation } from "react-router-dom";
```

### Créer navigate

```jsx
const navigate = useNavigate();
```

### Navigation avec données

```jsx
navigate("/page", {
  state: { nom: valeur }
});
```

### Récupérer les données

```jsx
const location = useLocation();

const nom = location.state?.nom;
```

### Objet complet

```jsx
navigate("/profil", {
  state: { user: user }
});

const user = location.state?.user;
```

### Sécuriser l'accès

```jsx
const nom = location.state?.nom || "Par défaut";
```

### Condition si pas de données

```jsx
if (!location.state) {
  return <p>Erreur</p>;
}
```

### Retour en arrière

```jsx
navigate(-1);
```

### Remplacer l'historique

```jsx
navigate("/page", { replace: true });
```

Avec cette fiche, tu peux résoudre tous les exercices d'examen qui demandent de transférer des données entre deux pages après un formulaire ou une requête API.