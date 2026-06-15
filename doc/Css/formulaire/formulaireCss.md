Pour les examens React, avoir un **CSS de formulaire réutilisable** te fait gagner énormément de temps. Voici une structure que tu peux copier-coller dans presque tous les projets CRUD.

---

# Formulaire de base

## HTML / React

```jsx
<form className="form">

  <div className="form-group">
    <label>Nom</label>
    <input
      type="text"
      placeholder="Entrer le nom"
    />
  </div>

  <div className="form-group">
    <label>Email</label>
    <input
      type="email"
      placeholder="Entrer l'email"
    />
  </div>

  <div className="form-group">
    <label>Age</label>
    <input
      type="number"
    />
  </div>

  <button className="btn-primary">
    Enregistrer
  </button>

</form>
```

---

# CSS

```css
.form{
    width: 100%;
    max-width: 500px;

    margin: auto;

    padding: 20px;

    background: white;

    border-radius: 10px;

    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.form-group{
    display: flex;
    flex-direction: column;

    margin-bottom: 15px;
}

.form-group label{
    margin-bottom: 5px;
    font-weight: bold;
}

.form-group input{
    padding: 10px;

    border: 1px solid #ccc;
    border-radius: 5px;

    outline: none;
}

.form-group input:focus{
    border-color: #2196f3;
}

.btn-primary{
    width: 100%;

    padding: 12px;

    border: none;

    border-radius: 5px;

    cursor: pointer;
}
```

---

# Formulaire sur deux colonnes

## HTML

```jsx
<form className="form">

  <div className="row">

    <div className="form-group">
      <label>Nom</label>
      <input />
    </div>

    <div className="form-group">
      <label>Prénom</label>
      <input />
    </div>

  </div>

</form>
```

## CSS

```css
.row{
    display: flex;
    gap: 15px;
}

.row .form-group{
    flex: 1;
}
```

---

# Select

## HTML

```jsx
<div className="form-group">

  <label>Ville</label>

  <select>

    <option>Tana</option>
    <option>Majunga</option>
    <option>Fianarantsoa</option>

  </select>

</div>
```

## CSS

```css
.form-group select{
    padding: 10px;

    border: 1px solid #ccc;
    border-radius: 5px;
}
```

---

# Textarea

## HTML

```jsx
<div className="form-group">

  <label>Description</label>

  <textarea />

</div>
```

## CSS

```css
.form-group textarea{
    min-height: 120px;

    padding: 10px;

    resize: vertical;

    border: 1px solid #ccc;
    border-radius: 5px;
}
```

---

# Checkbox

## HTML

```jsx
<div className="checkbox-group">

  <input type="checkbox" />

  <label>Utilisateur actif</label>

</div>
```

## CSS

```css
.checkbox-group{
    display: flex;
    align-items: center;
    gap: 10px;
}
```

---

# Radio Button

```jsx
<div className="radio-group">

  <label>
    <input type="radio" name="sexe"/>
    Homme
  </label>

  <label>
    <input type="radio" name="sexe"/>
    Femme
  </label>

</div>
```

---

## CSS

```css
.radio-group{
    display: flex;
    gap: 20px;
}
```

---

# Champ obligatoire

## HTML

```jsx
<label>
  Nom
  <span className="required">*</span>
</label>
```

## CSS

```css
.required{
    color: red;
}
```

---

# Message d'erreur

## HTML

```jsx
<div className="form-group">

  <label>Email</label>

  <input className="error"/>

  <small className="error-text">
    Email invalide
  </small>

</div>
```

## CSS

```css
.error{
    border-color: red !important;
}

.error-text{
    color: red;
    margin-top: 5px;
}
```

---

# Boutons alignés à droite

## HTML

```jsx
<div className="form-actions">

  <button type="button">
    Annuler
  </button>

  <button type="submit">
    Enregistrer
  </button>

</div>
```

## CSS

```css
.form-actions{
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}
```

---

# Formulaire + React + useState

```jsx
import { useState } from "react";

function UserForm(){

    const [user, setUser] =
        useState({
            nom:"",
            email:""
        });

    const handleChange = (e) => {

        setUser({
            ...user,
            [e.target.name]:
                e.target.value
        });

    };

    const submit = (e) => {

        e.preventDefault();

        console.log(user);

    };

    return(

        <form
            className="form"
            onSubmit={submit}
        >

            <div className="form-group">

                <label>Nom</label>

                <input
                    name="nom"
                    onChange={handleChange}
                />

            </div>

            <div className="form-group">

                <label>Email</label>

                <input
                    name="email"
                    onChange={handleChange}
                />

            </div>

            <button
                className="btn-primary"
                type="submit"
            >
                Enregistrer
            </button>

        </form>

    );
}
```

---

# Version professionnelle réutilisable

Les classes CSS que je te conseille de mémoriser :

```css
.form
.form-group
.row
.form-actions
.btn-primary
.btn-secondary
.error
.error-text
.required
.checkbox-group
.radio-group
```

Avec seulement ces 10 classes, tu peux construire rapidement :

* Formulaire de connexion
* Formulaire d'inscription
* CRUD utilisateur
* CRUD produit
* CRUD employé
* Formulaire de recherche
* Formulaire dans un popup modal

qui couvrent la majorité des exercices React donnés en examen.
