Pour un examen de codage Spring Boot, je te conseille d'avoir une fiche qui couvre les 80% des cas les plus fréquents :

* GET
* POST
* PUT
* DELETE
* Path Variable
* Query Parameter
* Request Body
* ResponseEntity
* DTO
* Appels React avec `fetch`

---

# 1. GET simple

## React

```javascript
const getUsers = async () => {
  const response = await fetch("http://localhost:8080/users");

  const data = await response.json();

  console.log(data);
};
```

## Spring Boot

```java
@RestController
@RequestMapping("/users")
public class UserController {

    @GetMapping
    public List<String> getUsers() {
        return List.of("Jean", "Paul", "Marie");
    }
}
```

URL :

```http
GET http://localhost:8080/users
```

---

# 2. GET avec Path Variable

Permet de récupérer un identifiant dans l'URL.

## React

```javascript
const getUser = async (id) => {
  const response = await fetch(
    `http://localhost:8080/users/${id}`
  );

  const data = await response.json();

  console.log(data);
};
```

Exemple :

```http
GET /users/5
```

## Spring Boot

```java
@GetMapping("/{id}")
public String getUserById(@PathVariable Long id) {
    return "Utilisateur " + id;
}
```

La valeur :

```java
id = 5
```

---

# 3. GET avec Query Parameters

URL :

```http
GET /users/search?name=Jean&age=20
```

## React

```javascript
const searchUser = async () => {

  const response = await fetch(
    "http://localhost:8080/users/search?name=Jean&age=20"
  );

  const data = await response.json();

  console.log(data);
};
```

## Spring Boot

```java
@GetMapping("/search")
public String searchUser(
        @RequestParam String name,
        @RequestParam Integer age) {

    return name + " - " + age;
}
```

Résultat :

```java
name = Jean
age = 20
```

---

# 4. POST avec Body JSON

## React

```javascript
const createUser = async () => {

  const user = {
    nom: "Jean",
    age: 25
  };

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

  const data = await response.json();

  console.log(data);
};
```

---

## DTO Java

```java
public class UserDto {

    private String nom;
    private Integer age;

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

## Spring Boot

```java
@PostMapping
public UserDto createUser(
        @RequestBody UserDto user) {

    return user;
}
```

Valeur reçue :

```json
{
  "nom": "Jean",
  "age": 25
}
```

---

# 5. PUT (Modification)

## React

```javascript
const updateUser = async () => {

  const user = {
    nom: "Paul",
    age: 30
  };

  const response = await fetch(
    "http://localhost:8080/users/1",
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(user)
    }
  );

  const data = await response.json();

  console.log(data);
};
```

---

## Spring Boot

```java
@PutMapping("/{id}")
public UserDto updateUser(
        @PathVariable Long id,
        @RequestBody UserDto user) {

    System.out.println(id);

    return user;
}
```

On récupère :

```java
id = 1
user.nom = "Paul"
user.age = 30
```

---

# 6. DELETE

## React

```javascript
const deleteUser = async (id) => {

  await fetch(
    `http://localhost:8080/users/${id}`,
    {
      method: "DELETE"
    }
  );
};
```

---

## Spring Boot

```java
@DeleteMapping("/{id}")
public String deleteUser(
        @PathVariable Long id) {

    return "Utilisateur supprimé : " + id;
}
```

---

# 7. Retourner un code HTTP

## Spring Boot

```java
@GetMapping("/{id}")
public ResponseEntity<String> getUser(
        @PathVariable Long id) {

    if(id <= 0){
        return ResponseEntity
                .badRequest()
                .body("Id invalide");
    }

    return ResponseEntity
            .ok("Utilisateur trouvé");
}
```

---

# 8. Recevoir plusieurs données

## URL

```http
PUT /users/5
```

Body :

```json
{
  "nom":"Jean",
  "age":20
}
```

## Spring Boot

```java
@PutMapping("/{id}")
public String updateUser(
        @PathVariable Long id,
        @RequestBody UserDto dto) {

    return id + " - " + dto.getNom();
}
```

Résultat :

```java
id = 5
dto.nom = Jean
dto.age = 20
```

---

# 9. Headers HTTP

## React

```javascript
await fetch(
  "http://localhost:8080/users",
  {
    headers:{
      "Authorization":"Bearer TOKEN"
    }
  }
);
```

## Spring Boot

```java
@GetMapping
public String getUsers(
        @RequestHeader("Authorization")
        String token) {

    return token;
}
```

---

# 10. Structure professionnelle recommandée

```
controller
│
├── UserController.java

service
│
├── UserService.java

repository
│
├── UserRepository.java

dto
│
├── UserDto.java

entity
│
├── User.java
```

Controller :

```java
@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserDto> getAll() {
        return service.getAll();
    }
}
```

---

# Annotations Spring Boot à connaître pour l'examen

| Annotation        | Utilité                  |
| ----------------- | ------------------------ |
| `@RestController` | Contrôleur REST          |
| `@RequestMapping` | Route principale         |
| `@GetMapping`     | GET                      |
| `@PostMapping`    | POST                     |
| `@PutMapping`     | PUT                      |
| `@DeleteMapping`  | DELETE                   |
| `@PathVariable`   | Paramètre URL            |
| `@RequestParam`   | Paramètre query          |
| `@RequestBody`    | Corps JSON               |
| `@RequestHeader`  | Header HTTP              |
| `@Autowired`      | Injection (ancien style) |
| `@Service`        | Service métier           |
| `@Repository`     | Accès base de données    |
| `@Entity`         | Table SQL                |
| `@Id`             | Clé primaire             |
| `@GeneratedValue` | Auto-incrément           |
| `ResponseEntity`  | Retour HTTP personnalisé |

Si ton examen porte aussi sur **Spring Boot + JPA/Hibernate**, je peux te faire une deuxième fiche ultra-compacte avec :

* `Entity`
* `Repository`
* `findAll()`
* `findById()`
* `save()`
* `deleteById()`
* relations `@OneToMany`, `@ManyToOne`
* exemples complets CRUD en moins de 2 pages.
