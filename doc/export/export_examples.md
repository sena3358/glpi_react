# Guide d'Exportation de Données (CSV & JSON) en React / TypeScript

Ce document présente une solution complète, réutilisable et typée en TypeScript pour exporter des listes d'éléments (comme des **Produits** et des **Clients**) au format **CSV** ou **JSON** directement depuis le navigateur.

---

## 🛠️ 1. Le Fichier Utilitaire : `exportUtils.ts`

Voici la fonction générique d'export. Elle est conçue pour accepter n'importe quel type d'objet (`T`) et générer un fichier téléchargeable proprement.

```typescript
/**
 * Utilitaires d'exportation de données dans le navigateur
 */

interface ExportCSVOptions<T> {
  data: T[];
  filename: string;
  // Les colonnes à exporter et leur libellé d'en-tête associé
  columns: {
    key: keyof T;
    label: string;
  }[];
  separator?: string;   // Séparateur de colonnes (défaut: ';')
  quoteChar?: string;   // Caractère d'encadrement du texte (défaut: '"')
  includeBOM?: boolean; // Ajouter le BOM UTF-8 pour Excel (défaut: true)
}

export class ExportService {
  /**
   * Exporte un tableau d'objets au format CSV
   * Gère le formatage des virgules, des guillemets et l'encodage UTF-8 (avec BOM paramétrable)
   */
  public static exportToCSV<T>({ 
    data, 
    filename, 
    columns, 
    separator = ';', 
    quoteChar = '"', 
    includeBOM = true 
  }: ExportCSVOptions<T>): void {
    const escapedQuoteChar = quoteChar + quoteChar;
    const escapeValue = (val: string) => val.split(quoteChar).join(escapedQuoteChar);

    // 1. Générer les en-têtes
    const headersRow = columns
      .map(col => `${quoteChar}${escapeValue(String(col.label))}${quoteChar}`)
      .join(separator);

    // 2. Générer les lignes de données
    const dataRows = data.map(item => {
      return columns.map(col => {
        const value = item[col.key];
        
        // Gérer les valeurs null ou undefined
        if (value === null || value === undefined) {
          return `${quoteChar}${quoteChar}`;
        }
        
        // Échapper le caractère de citation dans la valeur
        return `${quoteChar}${escapeValue(String(value))}${quoteChar}`;
      }).join(separator);
    });

    // 3. Assembler le contenu CSV complet
    const csvContent = [headersRow, ...dataRows].join('\n');

    // 4. Créer le Blob (avec ou sans le BOM UTF-8 \uFEFF indispensable pour le support des accents sous Excel)
    const contentWithBOM = includeBOM ? '\uFEFF' + csvContent : csvContent;
    const blob = new Blob([contentWithBOM], { type: 'text/csv;charset=utf-8;' });
    
    // 5. Déclencher le téléchargement dans le navigateur
    this.triggerDownload(blob, `${filename}.csv`);
  }

  /**
   * Exporte un tableau d'objets au format JSON
   */
  public static exportToJSON<T>(data: T[], filename: string): void {
    const jsonContent = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    this.triggerDownload(blob, `${filename}.json`);
  }

  /**
   * Fonction interne pour déclencher le téléchargement natif du navigateur
   */
  private static triggerDownload(blob: Blob, fullFilename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.setAttribute('href', url);
    link.setAttribute('download', fullFilename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Libérer la mémoire du navigateur associée au Blob URL
    URL.revokeObjectURL(url);
  }
}
```

---

## 💻 2. Exemples d'Intégration dans des Composants React

Voici comment utiliser ce service pour exporter vos **Produits** et vos **Clients**.

### 📦 Exemple A : Exportation des Produits

```tsx
import React from 'react';
import { ExportService } from '../utils/exportUtils';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  reference: string;
}

const ProductExportButton: React.FC<{ products: Product[] }> = ({ products }) => {
  const handleExportCSV = () => {
    ExportService.exportToCSV<Product>({
      data: products,
      filename: 'export_produits',
      columns: [
        { key: 'reference', label: 'Référence' },
        { key: 'name', label: 'Nom du Produit' },
        { key: 'category', label: 'Catégorie' },
        { key: 'price', label: 'Prix TTC (€)' }
      ]
    });
  };

  const handleExportJSON = () => {
    ExportService.exportToJSON(products, 'export_produits');
  };

  return (
    <div style={{ display: 'flex', gap: '10px' }}>
      <button onClick={handleExportCSV} className="btn-export">
        Exporter Produits en CSV
      </button>
      <button onClick={handleExportJSON} className="btn-export-json">
        Exporter Produits en JSON
      </button>
    </div>
  );
};
```

---

### 👥 Exemple B : Exportation des Clients

```tsx
import React from 'react';
import { ExportService } from '../utils/exportUtils';

interface Customer {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
}

const CustomerExportButton: React.FC<{ customers: Customer[] }> = ({ customers }) => {
  const handleExportCSV = () => {
    ExportService.exportToCSV<Customer>({
      data: customers,
      filename: 'export_clients',
      columns: [
        { key: 'id', label: 'ID Client' },
        { key: 'firstname', label: 'Prénom' },
        { key: 'lastname', label: 'Nom' },
        { key: 'email', label: 'Adresse Email' }
      ]
    });
  };

  return (
    <button onClick={handleExportCSV} className="btn-export">
      Exporter Clients en CSV
    </button>
  );
};
```

---

### ⚙️ Exemple C : Exporter avec un format personnalisé (ex: standard Américain ou TSV)

Vous pouvez passer des options optionnelles pour ajuster précisément le format du fichier CSV généré :

```tsx
const handleCustomExport = () => {
  ExportService.exportToCSV<Product>({
    data: products,
    filename: 'export_produits_tsv',
    columns: [
      { key: 'reference', label: 'Référence' },
      { key: 'name', label: 'Nom du Produit' }
    ],
    separator: '\t',      // Utilise une tabulation comme séparateur (Tab-Separated Values)
    quoteChar: "'",       // Utilise des guillemets simples (') pour encadrer le texte
    includeBOM: false     // Désactive le BOM UTF-8 (utile si le fichier est destiné à un autre script/code)
  });
};
```

---

## 🔍 3. Comment fonctionne ce code ? (Explications Détaillées)

### A. La structure d'un fichier CSV
Un fichier CSV (Comma-Separated Values) est un simple fichier texte. Chaque ligne représente un enregistrement, et chaque valeur est séparée par un délimiteur (ici, le point-virgule `;`, qui est le standard le plus compatible avec Microsoft Excel en français).
* Pour éviter que des virgules ou des espaces présents dans les données ne créent de fausses colonnes, **chaque valeur est entourée de guillemets doubles (`"`)**.
* Si une valeur contient elle-même un guillemet (ex: `Écran 24" plat`), la fonction remplace ce guillemet par deux guillemets (`""`) pour respecter la norme CSV.

### B. Le secret des accents français sous Excel : Le BOM UTF-8
Si vous exportez des accents comme `é`, `à`, ou `ç` en encodage UTF-8 classique, Excel les affichera mal (car Excel assume par défaut un encodage ANSI/ISO local).
* La solution consiste à préfixer le fichier par un **BOM (Byte Order Mark)**.
* Le caractère `\uFEFF` inséré au tout début du contenu indique explicitement à Excel : *"Ce fichier est en UTF-8, affiche correctement tous les caractères accentués"*.

### C. La création et le téléchargement du fichier en JavaScript
1. **Le `Blob` (Binary Large Object) :** Nous transformons notre texte brut de données (CSV ou JSON) en un objet binaire imitant un fichier physique sur le disque.
2. **`URL.createObjectURL(blob)` :** Cette méthode crée un lien URL temporaire et unique généré en mémoire (du type `blob:http://localhost/...`) qui pointe vers ce fichier.
3. **Le clic virtuel (`link.click()`) :** Nous créons un élément HTML `<a>` invisible, configurons l'attribut `download` (qui force le navigateur à télécharger au lieu d'ouvrir le fichier à l'écran), l'ajoutons temporairement au document, et simulons un clic dessus.
4. **Le nettoyage (`URL.revokeObjectURL`) :** Une fois le téléchargement déclenché, nous supprimons le lien et libérons la mémoire vive occupée par ce fichier virtuel pour éviter toute fuite de mémoire.
