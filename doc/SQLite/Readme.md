Pour un examen avec **Spring Boot + SQLite**, la bonne nouvelle est que **90% du code JPA est identique à MySQL ou PostgreSQL**. La différence est surtout dans la configuration.

---

# 1. Dépendances Maven

## Spring Data JPA

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-jpa</artifactId>
</dependency>
```

## SQLite JDBC

```xml
<dependency>
    <groupId>org.xerial</groupId>
    <artifactId>sqlite-jdbc</artifactId>
    <version>3.50.3.0</version>
</dependency>
```

## Dialect SQLite

```xml
<dependency>
    <groupId>org.hibernate.orm</groupId>
    <artifactId>hibernate-community-dialects</artifactId>
</dependency>
```

---

# 2. application.properties

## Base SQLite

```properties
spring.datasource.url=jdbc:sqlite:database.db
spring.datasource.driver-class-name=org.sqlite.JDBC

spring.jpa.database-platform=org.hibernate.community.dialect.SQLiteDialect

spring.jpa.show-sql=true
spring.jpa.hibernate.ddl-auto=update
```

---

# 3. Emplacement de la base

```properties
spring.datasource.url=jdbc:sqlite:database.db
```

créera :

```text
database.db
```

à la racine du projet.

---

## Chemin absolu

Windows :

```properties
spring.datasource.url=jdbc:sqlite:C:/data/database.db
```

Linux :

```properties
spring.datasource.url=jdbc:sqlite:/home/user/database.db
```

---

# 4. Entity SQLite

## User.java

```java
import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;

    private Integer age;

    public User() {
    }

    public User(String nom, Integer age) {
        this.nom = nom;
        this.age = age;
    }

    public Long getId() {
        return id;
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

# 5. Repository

```java
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository
        extends JpaRepository<User, Long> {

}
```

---

# 6. Service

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

    public User save(User user) {
        return repository.save(user);
    }

    public void delete(Long id) {
        repository.deleteById(id);
    }
}
```

---

# 7. Controller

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

    @PostMapping
    public User create(
            @RequestBody User user) {

        return service.save(user);
    }

    @DeleteMapping("/{id}")
    public void delete(
            @PathVariable Long id) {

        service.delete(id);
    }
}
```

---

# 8. Création automatique des tables

Avec :

```properties
spring.jpa.hibernate.ddl-auto=update
```

Hibernate génère automatiquement :

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom VARCHAR(255),
    age INTEGER
);
```

---

# 9. Insertion

## React

```javascript
await fetch(
  "http://localhost:8080/users",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      nom: "Jean",
      age: 20
    })
  }
);
```

## Spring

```java
@PostMapping
public User create(
        @RequestBody User user) {

    return service.save(user);
}
```

---

# 10. Lecture

## React

```javascript
const response =
 await fetch(
   "http://localhost:8080/users"
 );

const users =
 await response.json();

console.log(users);
```

## Spring

```java
@GetMapping
public List<User> getAll() {
    return service.getAll();
}
```

---

# 11. Recherche par ID

## Repository

```java
Optional<User> findById(Long id);
```

## Service

```java
public User getById(Long id) {

    return repository.findById(id)
            .orElseThrow();
}
```

## Controller

```java
@GetMapping("/{id}")
public User getById(
        @PathVariable Long id) {

    return service.getById(id);
}
```

---

# 12. Recherche personnalisée

## Repository

```java
List<User> findByNom(String nom);
```

Utilisation :

```java
repository.findByNom("Jean");
```

---

## Like

```java
List<User> findByNomContaining(
        String nom);
```

Equivalent SQL :

```sql
WHERE nom LIKE '%Jean%'
```

---

# 13. Relations SQLite

SQLite supporte les clés étrangères.

---

## ManyToOne

### User

```java
@ManyToOne
@JoinColumn(name = "entreprise_id")
private Entreprise entreprise;
```

---

## OneToMany

### Entreprise

```java
@OneToMany(mappedBy = "entreprise")
private List<User> users;
```

---

# 14. Voir la base SQLite

Commande :

```bash
sqlite3 database.db
```

Lister les tables :

```sql
.tables
```

Structure :

```sql
.schema users
```

Voir les données :

```sql
SELECT * FROM users;
```

Quitter :

```sql
.quit
```

---

# 15. SQL SQLite à connaître

Créer table :

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT,
    age INTEGER
);
```

Insertion :

```sql
INSERT INTO users(nom, age)
VALUES('Jean', 20);
```

Lecture :

```sql
SELECT * FROM users;
```

Recherche :

```sql
SELECT * FROM users
WHERE id = 1;
```

Modification :

```sql
UPDATE users
SET nom = 'Paul'
WHERE id = 1;
```

Suppression :

```sql
DELETE FROM users
WHERE id = 1;
```

---

# Les 10 lignes à mémoriser pour l'examen

```java
@Entity
class User {}
```

```java
@Id
@GeneratedValue(strategy = GenerationType.IDENTITY)
private Long id;
```

```java
interface UserRepository
extends JpaRepository<User, Long> {}
```

```java
repository.findAll();
```

```java
repository.findById(id);
```

```java
repository.save(user);
```

```java
repository.deleteById(id);
```

```java
@GetMapping
```

```java
@PostMapping
```

```java
@RequestBody User user
```

Avec ces éléments, tu peux réaliser un CRUD complet Spring Boot + SQLite en moins de 10 minutes lors d'un examen.
