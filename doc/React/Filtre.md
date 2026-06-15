Pour créer une fonction de filtrage personnalisée dans React qui retourne `true` ou `false`, vous manipulez ce qu'on appelle un **prédicat**.

La méthode `.filter()` attend une fonction qui renvoie `true` pour garder l'élément et `false` pour l'exclure. Voici comment structurer cela proprement.

---

### 1. La logique de base

Une fonction de filtre classique ressemble à ceci :

```javascript
const estValide = (element) => {
  if (element.condition === true) {
    return true; // L'élément est gardé
  } else {
    return false; // L'élément est supprimé
  }
};

```

En réalité, on écrit cela de manière beaucoup plus concise car la condition elle-même est déjà une expression booléenne :

```javascript
// Version simplifiée
const estValide = (element) => element.age >= 18; 

```

---

### 2. Application dans un composant React

Si vous avez une logique métier complexe, ne l'écrivez pas directement dans le `.filter()`. Extrayez-la dans une **fonction nommée** en dehors du composant (si elle ne dépend pas de l'état local) ou à l'intérieur (si elle a besoin de variables).

```jsx
const ListeProduits = ({ produits }) => {
  
  // Fonction de filtrage personnalisée
  const filtreProduitDisponible = (produit) => {
    // Ici, vous pouvez ajouter autant de logiques que nécessaire
    const estEnStock = produit.stock > 0;
    const estEnPromotion = produit.prix < 50;

    // Retourne true uniquement si les deux conditions sont remplies
    return estEnStock && estEnPromotion;
  };

  return (
    <ul>
      {produits.filter(filtreProduitDisponible).map(p => (
        <li key={p.id}>{p.nom}</li>
      ))}
    </ul>
  );
};

```

---

### 3. Les règles d'or pour votre fonction

Pour que votre fonction de retour `true/false` fonctionne parfaitement :

* **Le retour explicite :** Si vous utilisez des accolades `{}` dans votre fonction, vous **devez** écrire le mot-clé `return`.
* *Correct :* `(p) => { return p.prix > 10; }`
* *Correct :* `(p) => p.prix > 10;` (retour implicite)


* **Immuabilité :** Votre fonction doit se contenter de tester l'élément. Elle ne doit **jamais** modifier l'objet d'origine (pas de `produit.prix = 0` à l'intérieur).
* **Tests de bordure (Edge cases) :** Assurez-vous que votre fonction gère les cas où les données pourraient être `null` ou `undefined` pour éviter les erreurs de plantage (ex: `return element && element.active === true`).

---

### Exemple avec une logique complexe

Imaginons que vous vouliez filtrer une liste d'utilisateurs avec plusieurs critères :

```javascript
const verifierUtilisateur = (user) => {
  const aUnEmail = !!user.email; // Convertit en booléen
  const estActif = user.statut === 'actif';
  const estAdmin = user.role === 'admin';

  // Logique métier : On veut soit les admins, soit les utilisateurs actifs ayant un email
  return estAdmin || (estActif && aUnEmail);
};

// Utilisation :
const resultat = utilisateurs.filter(verifierUtilisateur);

```

Cette approche rend votre code beaucoup plus facile à tester : vous pouvez isoler `verifierUtilisateur` dans un fichier de tests et vérifier qu'il retourne bien `true` ou `false` selon vos attentes.

Est-ce que cette structure vous aide à mieux visualiser comment isoler votre logique de filtrage ?