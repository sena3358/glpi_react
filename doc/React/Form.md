Pour un examen React, les questions sur les formulaires tombent très souvent :

* récupérer la valeur d'un input
* gérer plusieurs champs
* envoyer un formulaire
* utiliser `useState`
* gérer un `select`
* gérer une `checkbox`
* envoyer les données à une API Spring Boot

---

# 1. Input simple

## React

```jsx
import { useState } from "react";

function App() {

  const [nom, setNom] = useState("");

  return (
    <>
      <input
        type="text"
        value={nom}
        onChange={(e) => setNom(e.target.value)}
      />

      <p>{nom}</p>
    </>
  );
}

export default App;
```

---

## Explication

```jsx
value={nom}
```

Valeur affichée dans l'input.

```jsx
onChange={(e) => setNom(e.target.value)}
```

Met à jour le state à chaque frappe.

---

# 2. Afficher la valeur au clic

```jsx
import { useState } from "react";

function App() {

  const [nom, setNom] = useState("");

  const afficher = () => {
    console.log(nom);
  };

  return (
    <>
      <input
        type="text"
        onChange={(e) => setNom(e.target.value)}
      />

      <button onClick={afficher}>
        Afficher
      </button>
    </>
  );
}
```

---

# 3. Plusieurs inputs

```jsx
import { useState } from "react";

function App() {

  const [nom, setNom] = useState("");
  const [age, setAge] = useState("");

  return (
    <>
      <input
        placeholder="Nom"
        onChange={(e) => setNom(e.target.value)}
      />

      <input
        placeholder="Age"
        onChange={(e) => setAge(e.target.value)}
      />

      <button
        onClick={() =>
          console.log(nom, age)
        }
      >
        Afficher
      </button>
    </>
  );
}
```

---

# 4. Formulaire avec objet

Méthode professionnelle.

```jsx
import { useState } from "react";

function App() {

  const [user, setUser] = useState({
    nom: "",
    age: ""
  });

  return (
    <>
      <input
        placeholder="Nom"
        onChange={(e) =>
          setUser({
            ...user,
            nom: e.target.value
          })
        }
      />

      <input
        placeholder="Age"
        onChange={(e) =>
          setUser({
            ...user,
            age: e.target.value
          })
        }
      />

      <button
        onClick={() => console.log(user)}
      >
        Afficher
      </button>
    </>
  );
}
```

Résultat :

```javascript
{
  nom: "Jean",
  age: "20"
}
```

---

# 5. Une seule fonction pour tous les champs

Très demandé.

```jsx
import { useState } from "react";

function App() {

  const [user, setUser] = useState({
    nom: "",
    age: ""
  });

  const handleChange = (e) => {

    setUser({
      ...user,
      [e.target.name]: e.target.value
    });

  };

  return (
    <>
      <input
        name="nom"
        onChange={handleChange}
      />

      <input
        name="age"
        onChange={handleChange}
      />
    </>
  );
}
```

---

# 6. Empêcher le rechargement du formulaire

```jsx
const submit = (e) => {

  e.preventDefault();

  console.log("Envoyé");

};
```

---

```jsx
<form onSubmit={submit}>

  <input
    name="nom"
  />

  <button type="submit">
    Envoyer
  </button>

</form>
```

---

# 7. Envoyer vers Spring Boot

## React

```jsx
const submit = async (e) => {

  e.preventDefault();

  await fetch(
    "http://localhost:8080/users",
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/json"
      },
      body: JSON.stringify(user)
    }
  );

};
```

---

## Spring Boot

```java
@PostMapping("/users")
public User create(
        @RequestBody User user) {

    return user;
}
```

---

# 8. Select

## React

```jsx
const [ville, setVille] =
  useState("");

<select
  onChange={(e) =>
    setVille(e.target.value)
  }
>
  <option value="">
    Choisir
  </option>

  <option value="Tana">
    Tana
  </option>

  <option value="Fianarantsoa">
    Fianarantsoa
  </option>
</select>
```

Valeur :

```javascript
"Tana"
```

---

# 9. Checkbox

## React

```jsx
const [actif, setActif] =
  useState(false);

<input
  type="checkbox"
  checked={actif}
  onChange={(e) =>
    setActif(e.target.checked)
  }
/>
```

Valeur :

```javascript
true
false
```

---

# 10. Radio Button

```jsx
const [sexe, setSexe] =
  useState("");

<input
  type="radio"
  value="H"
  name="sexe"
  onChange={(e) =>
    setSexe(e.target.value)
  }
/>

<input
  type="radio"
  value="F"
  name="sexe"
  onChange={(e) =>
    setSexe(e.target.value)
  }
/>
```

Résultat :

```javascript
"H"
```

ou

```javascript
"F"
```

---

# 11. Récupérer directement le formulaire

Alternative moins utilisée.

```jsx
const submit = (e) => {

  e.preventDefault();

  const formData =
    new FormData(e.target);

  console.log(
    formData.get("nom")
  );

};
```

---

```jsx
<form onSubmit={submit}>

  <input
    name="nom"
  />

  <button>
    Envoyer
  </button>

</form>
```

---

# 12. Upload de fichier

```jsx
const [file, setFile] =
  useState(null);

<input
  type="file"
  onChange={(e) =>
    setFile(e.target.files[0])
  }
/>
```

---

Envoi :

```jsx
const formData =
  new FormData();

formData.append(
  "file",
  file
);

await fetch(
  "http://localhost:8080/upload",
  {
    method: "POST",
    body: formData
  }
);
```

---

Spring Boot :

```java
@PostMapping("/upload")
public String upload(
        @RequestParam("file")
        MultipartFile file) {

    return file.getOriginalFilename();
}
```

---

# Les lignes à mémoriser pour l'examen

### State

```jsx
const [nom, setNom] =
useState("");
```

### Input

```jsx
<input
  value={nom}
  onChange={(e) =>
    setNom(e.target.value)
  }
/>
```

### Formulaire

```jsx
<form onSubmit={submit}>
```

### Empêcher le refresh

```jsx
e.preventDefault();
```

### JSON vers API

```jsx
body: JSON.stringify(user)
```

### Header JSON

```jsx
headers: {
  "Content-Type":
  "application/json"
}
```

### Récupérer une checkbox

```jsx
e.target.checked
```

### Récupérer un input

```jsx
e.target.value
```

### Input générique

```jsx
[e.target.name]:
e.target.value
```

### Fichier

```jsx
e.target.files[0]
```

Avec cette fiche + les fiches Spring Boot (Controller, Service, Repository, Entity), tu couvres généralement la majorité des exercices CRUD React + Spring Boot donnés en examen.
