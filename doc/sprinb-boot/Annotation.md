Pour un examen Spring Boot, la partie **Entity + Repository + Service + Controller** est souvent ce qui rapporte le plus de points. Voici une fiche que tu peux quasiment recopier pendant l'examen.

---

# Structure d'un projet Spring Boot

```text
src/main/java

controller
│
├── UserController.java

service
│
├── UserService.java

repository
│
├── UserRepository.java

entity
│
├── User.java

dto
│
├── UserDto.java
```

---

# 1. Entity

Une Entity représente une table dans la base de données.

## Table SQL

```sql
CREATE TABLE user (
    id BIGINT PRIMARY KEY,
    nom VARCHAR(255),
    age INTEGER
);
```

## Entity Java

```java
import jakarta.persistence.*;

@Entity
@Table(name = "user")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;

    private Integer age;

    public User() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }
}
```

---

# Annotations Entity importantes

| Annotation        | Utilité                     |
| ----------------- | --------------------------- |
| `@Entity`         | Déclare une table           |
| `@Table`          | Nom de la table             |
| `@Id`             | Clé primaire                |
| `@GeneratedValue` | Auto-incrément              |
| `@Column`         | Configuration d'une colonne |
| `@Transient`      | Champ non stocké en base    |

---

# Exemple @Column

```java
@Column(name = "nom_complet")
private String nom;
```

SQL :

```sql
nom_complet VARCHAR(255)
```

---

# Exemple @Transient

```java
@Transient
private Integer ageTemporaire;
```

Ce champ n'existe pas dans la base.

---

# 2. Repository

Le Repository permet de communiquer avec la base.

## Repository

```java
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository
        extends JpaRepository<User, Long> {

}
```

---

# Méthodes disponibles automatiquement

```java
userRepository.findAll();
```

Retourne tous les utilisateurs.

---

```java
userRepository.findById(1L);
```

Retourne un Optional.

---

```java
userRepository.save(user);
```

Insert ou Update.

---

```java
userRepository.deleteById(1L);
```

Supprime un utilisateur.

---

```java
userRepository.count();
```

Compte le nombre de lignes.

---

```java
userRepository.existsById(1L);
```

Vérifie l'existence.

---

# Repository personnalisé

## Méthode automatique

```java
public interface UserRepository
        extends JpaRepository<User, Long> {

    List<User> findByNom(String nom);

}
```

Utilisation :

```java
userRepository.findByNom("Jean");
```

---

# Plusieurs critères

```java
List<User> findByNomAndAge(
        String nom,
        Integer age
);
```

Utilisation :

```java
userRepository.findByNomAndAge(
        "Jean",
        20
);
```

---

# Like SQL

```java
List<User> findByNomContaining(
        String nom
);
```

Equivalent SQL :

```sql
WHERE nom LIKE '%Jean%'
```

---

# 3. Service

Le Service contient la logique métier.

## Service

```java
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository repository;

    public UserService(
            UserRepository repository) {

        this.repository = repository;
    }

    public List<User> getAll() {
        return repository.findAll();
    }

}
```

---

# Service avec création

```java
public User create(User user) {

    return repository.save(user);
}
```

---

# Service avec recherche

```java
public User getById(Long id) {

    return repository.findById(id)
            .orElseThrow();
}
```

---

# Service avec suppression

```java
public void delete(Long id) {

    repository.deleteById(id);
}
```

---

# 4. Controller + Service + Repository

## Controller

```java
@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService service;

    public UserController(
            UserService service) {

        this.service = service;
    }

    @GetMapping
    public List<User> getAll() {

        return service.getAll();
    }

}
```

---

# Création complète

## Controller

```java
@PostMapping
public User create(
        @RequestBody User user) {

    return service.create(user);
}
```

## Service

```java
public User create(User user) {

    return repository.save(user);
}
```

## Repository

```java
public interface UserRepository
        extends JpaRepository<User, Long> {

}
```

---

# Modification complète

## Controller

```java
@PutMapping("/{id}")
public User update(
        @PathVariable Long id,
        @RequestBody User user) {

    return service.update(id, user);
}
```

## Service

```java
public User update(
        Long id,
        User user) {

    User existing =
            repository.findById(id)
                      .orElseThrow();

    existing.setNom(user.getNom());
    existing.setAge(user.getAge());

    return repository.save(existing);
}
```

---

# Suppression complète

## Controller

```java
@DeleteMapping("/{id}")
public void delete(
        @PathVariable Long id) {

    service.delete(id);
}
```

## Service

```java
public void delete(Long id) {

    repository.deleteById(id);
}
```

---

# Relation ManyToOne

## Exemple

Un utilisateur appartient à une entreprise.

### User

```java
@ManyToOne
@JoinColumn(name = "entreprise_id")
private Entreprise entreprise;
```

SQL :

```sql
entreprise_id BIGINT
```

---

# Relation OneToMany

Une entreprise possède plusieurs utilisateurs.

### Entreprise

```java
@OneToMany(
        mappedBy = "entreprise")
private List<User> users;
```

---

# Relation ManyToMany

Exemple :

* Un étudiant suit plusieurs cours
* Un cours contient plusieurs étudiants

```java
@ManyToMany
@JoinTable(
        name = "etudiant_cours",
        joinColumns =
            @JoinColumn(name = "etudiant_id"),
        inverseJoinColumns =
            @JoinColumn(name = "cours_id")
)
private List<Cours> cours;
```

---

# Les annotations les plus importantes à mémoriser

| Annotation        | Utilité          |
| ----------------- | ---------------- |
| `@Entity`         | Table            |
| `@Table`          | Nom table        |
| `@Id`             | Clé primaire     |
| `@GeneratedValue` | Auto-incrément   |
| `@Column`         | Colonne          |
| `@Transient`      | Non stocké       |
| `@Repository`     | Accès données    |
| `@Service`        | Métier           |
| `@RestController` | API              |
| `@Autowired`      | Injection        |
| `@ManyToOne`      | N vers 1         |
| `@OneToMany`      | 1 vers N         |
| `@ManyToMany`     | N vers N         |
| `@JoinColumn`     | Clé étrangère    |
| `JpaRepository`   | CRUD automatique |

### CRUD JPA à retenir absolument

```java
repository.findAll();
repository.findById(id);
repository.save(entity);
repository.deleteById(id);
repository.count();
repository.existsById(id);
```

Avec seulement ces 6 méthodes, tu peux réaliser la majorité des exercices CRUD donnés en examen Spring Boot.
