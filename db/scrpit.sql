CREATE TABLE statu_ticket(
   Id_statu_ticket INTEGER,
   glpi_id INTEGER,
   libelle TEXT,
   couleur TEXT,
   PRIMARY KEY(Id_statu_ticket)
);


CREATE TABLE cout_ticket(
   Id_cout INTEGER,
   glpi_id_ticket INTEGER,
   valeur FLOAT,
   valeur_reouverture FLOAT,
   PRIMARY KEY(Id_cout)
)

-- INSERT INTO statu_ticket (glpi_id, libelle, couleur) VALUES
-- (1, 'Vaovao', '#D0E7FF'),       -- Nouveau (Bleu clair comme sur l'image)
-- (2, 'Efa miasa', '#FFEAD2'),     -- En cours / Assigned (Orange clair)
-- (3, 'Miantona', '#FFF2CC'),      -- Planifié / En attente (Jaune clair)
-- (4, 'Efa miandry', '#FCE4D6'),   -- En attente de validation (Rose/Saumon)
-- (5, 'Voavaha', '#D1E7DD'),       -- Résolu (Vert clair)
-- (6, 'Vita', '#D1E7DD');          -- Clos / Terminé (Vert clair comme sur l'image)

INSERT INTO statu_ticket (glpi_id, libelle, couleur) VALUES
(1, 'Vaovao', '#D0E7FF'),       -- Nouveau (Bleu clair comme sur l'image)
(2, 'Efa manao', '#FFEAD2'),     -- Résolu (Vert clair)
(6, 'Vita', '#D1E7DD');          -- Clos / Terminé (Vert clair comme sur l'image)