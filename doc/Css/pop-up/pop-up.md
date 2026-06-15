Pour un examen ou un projet rapide, il est pratique d'avoir une **bibliothèque CSS personnelle** réutilisable. Commençons par un **popup (modal)**, car c'est un composant très fréquent.

---

# Popup (Modal) CSS réutilisable

## HTML / React

```jsx
<div className="modal-overlay">

  <div className="modal">

    <div className="modal-header">
      <h2>Titre</h2>
    </div>

    <div className="modal-body">
      Contenu du popup
    </div>

    <div className="modal-footer">
      <button>Annuler</button>
      <button>Valider</button>
    </div>

  </div>

</div>
```

---

# CSS

```css
.modal-overlay{
    position: fixed;
    top: 0;
    left: 0;

    width: 100%;
    height: 100%;

    background: rgba(0,0,0,0.5);

    display: flex;
    justify-content: center;
    align-items: center;

    z-index: 1000;
}

.modal{
    background: white;

    width: 500px;
    max-width: 90%;

    border-radius: 10px;

    box-shadow: 0 5px 20px rgba(0,0,0,0.3);

    overflow: hidden;
}

.modal-header{
    padding: 15px 20px;
    border-bottom: 1px solid #ddd;
}

.modal-body{
    padding: 20px;
}

.modal-footer{
    padding: 15px 20px;

    display: flex;
    justify-content: flex-end;
    gap: 10px;

    border-top: 1px solid #ddd;
}
```

---

# Utilisation React

## Afficher / cacher

```jsx
import { useState } from "react";

function App(){

  const [open, setOpen] =
    useState(false);

  return(
    <>
      <button
        onClick={() => setOpen(true)}
      >
        Ouvrir
      </button>

      {open && (

        <div className="modal-overlay">

          <div className="modal">

            <div className="modal-header">
              <h2>Confirmation</h2>
            </div>

            <div className="modal-body">
              Voulez-vous continuer ?
            </div>

            <div className="modal-footer">

              <button
                onClick={() =>
                  setOpen(false)
                }
              >
                Annuler
              </button>

              <button>
                Valider
              </button>

            </div>

          </div>

        </div>

      )}
    </>
  );
}
```

---

# Fermer en cliquant à l'extérieur

```jsx
<div
  className="modal-overlay"
  onClick={() => setOpen(false)}
>

  <div
    className="modal"
    onClick={(e) => e.stopPropagation()}
  >

    ...
    
  </div>

</div>
```

---

# Animation d'apparition

Ajoute ceci :

```css
.modal{
    animation: modalAppear 0.3s ease;
}

@keyframes modalAppear{

    from{
        opacity: 0;
        transform: scale(0.8);
    }

    to{
        opacity: 1;
        transform: scale(1);
    }

}
```

---

# Popup plein écran mobile

```css
@media(max-width:768px){

    .modal{
        width: 95%;
    }

}
```

---

# Version "Alerte"

```html
<div class="modal-body">
    Utilisateur supprimé avec succès.
</div>
```

---

# Version "Confirmation"

```html
<div class="modal-body">
    Êtes-vous sûr de vouloir supprimer cet utilisateur ?
</div>
```

---

# Version "Formulaire"

```jsx
<div className="modal-body">

  <input
    type="text"
    placeholder="Nom"
  />

  <input
    type="email"
    placeholder="Email"
  />

</div>
```

Ajoute :

```css
.modal-body input{
    width: 100%;
    padding: 10px;
    margin-bottom: 10px;

    border: 1px solid #ccc;
    border-radius: 5px;
}
```

---

# Explication des propriétés importantes

| CSS                      | Utilité                          |
| ------------------------ | -------------------------------- |
| `position: fixed`        | Reste visible même au scroll     |
| `top:0; left:0`          | Commence en haut à gauche        |
| `width:100%`             | Toute la largeur                 |
| `height:100%`            | Toute la hauteur                 |
| `display:flex`           | Active Flexbox                   |
| `justify-content:center` | Centre horizontalement           |
| `align-items:center`     | Centre verticalement             |
| `z-index:1000`           | Passe devant les autres éléments |
| `border-radius`          | Coins arrondis                   |
| `box-shadow`             | Ombre                            |
| `animation`              | Animation d'apparition           |

---

# Version ultra-courte à mémoriser

```css
.modal-overlay{
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,.5);

    display: flex;
    justify-content: center;
    align-items: center;
}

.modal{
    background: white;
    padding: 20px;
    border-radius: 10px;
}
```

Et en React :

```jsx
{open && (
  <div className="modal-overlay">
    <div className="modal">
      Mon popup
    </div>
  </div>
)}
```

C'est la version minimale qui fonctionne dans presque tous les examens React. Ensuite tu peux enrichir avec header, body, footer, animation et fermeture au clic extérieur.
