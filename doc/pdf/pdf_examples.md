# Guide d'Exportation de Données (PDF) en React / TypeScript

Ce document présente une solution complète, réutilisable et typée en TypeScript pour exporter des listes d'éléments (comme des **Produits** et des **Clients**) au format **PDF** directement depuis le navigateur, avec une mise en page soignée, responsive et personnalisable.

---

## 🛠️ 1. Le Fichier Utilitaire : `pdfUtils.ts`

Voici la fonction générique d'export en PDF. Elle est conçue pour accepter n'importe quel type d'objet (`T`), générer un document HTML hautement stylisé dans un iframe temporaire et déclencher l'impression ou la sauvegarde PDF native du navigateur.

```typescript
/**
 * Utilitaires d'exportation de données en PDF dans le navigateur
 */

interface ExportPDFOptions<T> {
  data: T[];
  filename: string;
  title: string;
  columns: {
    key: keyof T;
    label: string;
  }[];
  orientation?: 'portrait' | 'landscape'; // Orientation de la page (défaut: 'portrait')
  themeColor?: string; // Couleur primaire appliquée aux en-têtes et bordures (défaut: '#1e3a8a')
}

export class PdfService {
  /**
   * Exporte un tableau d'objets au format PDF en utilisant l'impression native du navigateur
   * Cette méthode génère un document HTML parfaitement stylisé et structuré dans un iframe temporaire
   */
  public static exportToPDF<T>({
    data,
    filename,
    title,
    columns,
    orientation = 'portrait',
    themeColor = '#1e3a8a'
  }: ExportPDFOptions<T>): void {
    // 1. Sauvegarder le titre original du document (utilisé par le navigateur pour nommer le fichier PDF généré)
    const originalTitle = document.title;
    document.title = filename;

    // 2. Générer le contenu HTML du PDF
    const htmlContent = this.generateHTML(title, data, columns, orientation, themeColor);

    // 3. Créer un iframe invisible pour isoler l'impression du reste de l'application
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.zIndex = '-1000';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      console.error("Impossible d'accéder au document de l'iframe d'impression.");
      document.body.removeChild(iframe);
      document.title = originalTitle;
      return;
    }

    doc.open();
    doc.write(htmlContent);
    doc.close();

    // 4. Déclencher l'impression après un court délai pour s'assurer du rendu des styles
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      
      // 5. Nettoyer l'iframe et restaurer le titre de la page après l'impression
      document.body.removeChild(iframe);
      document.title = originalTitle;
    }, 500);
  }

  /**
   * Génère le template HTML complet avec styles CSS premium adaptés à l'impression
   */
  private static generateHTML<T>(
    title: string,
    data: T[],
    columns: { key: keyof T; label: string }[],
    orientation: 'portrait' | 'landscape',
    themeColor: string
  ): string {
    const formattedDate = new Date().toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Générer les en-têtes de colonnes
    const headersHtml = columns
      .map(col => `<th>${this.escapeHTML(String(col.label))}</th>`)
      .join('');

    // Générer les lignes du tableau
    const rowsHtml = data
      .map(item => {
        const cellsHtml = columns
          .map(col => {
            const value = item[col.key];
            const displayValue = value !== null && value !== undefined ? String(value) : '';
            return `<td>${this.escapeHTML(displayValue)}</td>`;
          })
          .join('');
        return `<tr>${cellsHtml}</tr>`;
      })
      .join('');

    return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>${this.escapeHTML(title)}</title>
  <style>
    @page {
      size: A4 ${orientation};
      margin: 15mm;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      font-size: 10pt;
      line-height: 1.5;
    }

    /* En-tête du document */
    .header-container {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 3px solid ${themeColor};
      padding-bottom: 12px;
      margin-bottom: 25px;
    }

    .header-title h1 {
      margin: 0;
      font-size: 20pt;
      color: ${themeColor};
      font-weight: 700;
      letter-spacing: -0.5px;
    }

    .header-meta {
      text-align: right;
      font-size: 8.5pt;
      color: #475569;
    }

    .header-meta div {
      margin-bottom: 2px;
    }

    /* Tableau */
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }

    th {
      background-color: ${themeColor};
      color: #ffffff;
      font-weight: 600;
      text-align: left;
      padding: 10px 12px;
      font-size: 9pt;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    td {
      padding: 9px 12px;
      border-bottom: 1px solid #e2e8f0;
      font-size: 9pt;
      color: #334155;
    }

    tr:nth-child(even) td {
      background-color: #f8fafc;
    }

    /* Éviter de couper une ligne au milieu lors du saut de page */
    tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    /* Message de fin / signature */
    .closing-note {
      margin-top: 40px;
      font-size: 8.5pt;
      color: #64748b;
      text-align: center;
      font-style: italic;
    }
  </style>
</head>
<body>
  <div class="header-container">
    <div class="header-title">
      <h1>${this.escapeHTML(title)}</h1>
    </div>
    <div class="header-meta">
      <div><strong>Date :</strong> ${formattedDate}</div>
      <div><strong>Total :</strong> ${data.length} ligne${data.length > 1 ? 's' : ''}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        ${headersHtml}
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="closing-note">
    Document généré automatiquement à des fins de consultation.
  </div>
</body>
</html>
    `;
  }

  /**
   * Sécurise le contenu textuel contre les injections de code HTML
   */
  private static escapeHTML(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
```

---

## 💻 2. Exemples d'Intégration dans des Composants React

Voici comment utiliser ce service pour exporter vos **Produits** et vos **Clients**.

### 📦 Exemple A : Exportation des Produits en PDF

```tsx
import React from 'react';
import { PdfService } from '../utils/pdfUtils';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  reference: string;
}

const ProductPdfButton: React.FC<{ products: Product[] }> = ({ products }) => {
  const handleExportPDF = () => {
    PdfService.exportToPDF<Product>({
      data: products,
      filename: 'rapport_produits',
      title: 'Catalogue des Produits',
      columns: [
        { key: 'reference', label: 'Référence' },
        { key: 'name', label: 'Nom du Produit' },
        { key: 'category', label: 'Catégorie' },
        { key: 'price', label: 'Prix TTC (€)' }
      ]
    });
  };

  return (
    <button onClick={handleExportPDF} className="btn-pdf-export">
      Exporter Produits en PDF
    </button>
  );
};
```

---

### 👥 Exemple B : Exportation des Clients en PDF

```tsx
import React from 'react';
import { PdfService } from '../utils/pdfUtils';

interface Customer {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
}

const CustomerPdfButton: React.FC<{ customers: Customer[] }> = ({ customers }) => {
  const handleExportPDF = () => {
    PdfService.exportToPDF<Customer>({
      data: customers,
      filename: 'liste_clients',
      title: 'Fichier Clients Actifs',
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'firstname', label: 'Prénom' },
        { key: 'lastname', label: 'Nom' },
        { key: 'email', label: 'Adresse Email' }
      ]
    });
  };

  return (
    <button onClick={handleExportPDF} className="btn-pdf-export">
      Exporter Clients en PDF
    </button>
  );
};
```

---

### ⚙️ Exemple C : Exporter avec un format personnalisé (Orientation Paysage et Couleur Personnalisée)

Vous pouvez passer des options optionnelles pour ajuster l'orientation du document (portrait/paysage) ou appliquer une couleur d'en-tête correspondant à l'identité visuelle de votre module :

```tsx
const handleCustomPdfExport = () => {
  PdfService.exportToPDF<Product>({
    data: products,
    filename: 'export_catalogue_large',
    title: 'Catalogue de Produits (Format Large)',
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'reference', label: 'Référence' },
      { key: 'name', label: 'Désignation' },
      { key: 'category', label: 'Catégorie de produit' },
      { key: 'price', label: 'Prix de Vente Unitaire (€)' }
    ],
    orientation: 'landscape',  // Active le mode Paysage (idéal pour les listes contenant de nombreuses colonnes)
    themeColor: '#10b981'      // Applique un vert émeraude élégant comme couleur principale
  });
};
```

---

## 🔍 3. Comment fonctionne ce code ? (Explications Détaillées)

### A. La structure d'un rendu PDF professionnel
Le PDF généré par cette solution repose sur du **HTML5 sémantique** et des **règles CSS avancées adaptées à l'impression**. 
* L'utilisation de `@page` permet de définir précisément le format de page ciblé (A4) et son orientation (`portrait` ou `landscape`), ainsi que les marges d'impression physiques pour éviter les rognages.
* Un style CSS premium (polices systèmes élégantes, contrastes optimisés, ombres éliminées, couleurs uniformes) est injecté pour s'assurer que le rendu papier ou numérique soit irréprochable.

### B. Le secret du support des caractères accentués et du saut de page
* Contrairement à certaines librairies externes comme `jspdf` qui nécessitent le chargement de polices tierces pour afficher correctement les accents français (`é`, `à`, `ç`), la méthode native du navigateur utilise l'encodage complet du système local et de l'iframe (défini en `utf-8`), éliminant tout problème de police corrompue.
* Pour éviter le fractionnement d'une ligne de tableau au milieu d'un mot lors d'un saut de page, nous utilisons la propriété CSS `break-inside: avoid;` (ou `page-break-inside: avoid;`) sur les éléments `tr`. Cela force le navigateur à déplacer proprement la ligne entière sur la page suivante si l'espace restant est insuffisant.

### C. La génération dynamique via un iframe invisible
1. **L'isolation contextuelle (iframe) :** Plutôt que de lancer l'impression sur la fenêtre principale (ce qui afficherait les boutons, le menu latéral et le dashboard complet), nous créons un élément `<iframe>` masqué en CSS.
2. **L'injection dynamique :** Nous écrivons dynamiquement le code HTML5 complet (avec les styles CSS ad-hoc et le tableau généré) directement dans le document de cet iframe grâce à `iframe.contentDocument.write()`.
3. **Le déclenchement d'impression ciblé :** Nous focalisons l'iframe et exécutons sa méthode `print()`. Le navigateur ouvre alors sa boîte de dialogue d'impression native (permettant soit d'imprimer physiquement, soit de choisir l'option *"Enregistrer au format PDF"*).
4. **Le nettoyage automatique :** Dès que l'utilisateur valide ou annule l'impression, l'iframe temporaire est supprimé du DOM et le titre du navigateur est restauré à sa valeur d'origine afin d'éviter toute pollution visuelle ou fuite de mémoire.
