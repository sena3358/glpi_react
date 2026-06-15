import { fetchGLPILegacy } from './fetchGLPI';

export interface DocumentItem {
    id?: number;
    documents_id: number;
    itemtype: string;
    items_id: number;
    [key: string]: unknown;
}

export interface Document {
    id: number;
    name: string;
    filename: string;
    filepath: string;
    date_creation: string;
    date_mod: string;
    is_visible: boolean;
    documentcategories_id: number;
}

export interface IDocumentService {
    uploadDocument(formData: FormData): Promise<{ id: number }>;
    linkDocument(link: DocumentItem): Promise<{ id: number }>;
    updateDocumentDetails(id: number, details: { name: string; filename: string }): Promise<void>;
    getDocumentById(id: number): Promise<Document>;
    getDocumentsByItem(itemId: number, itemtype: string): Promise<Document[]>;
    deleteDocument(id: number): Promise<void>;
    unlinkDocument(documentId: number, itemId: number, itemtype: string): Promise<void>;
}

export class DocumentService implements IDocumentService {

    async uploadDocument(formData: FormData): Promise<{ id: number }> {
        return fetchGLPILegacy<{ id: number }>('/Document', {
            method: 'POST',
            body: formData,
            headers: {
                'Content-Type': 'MULTIPART_FORM_DATA'
            }
        });
    }

    async updateDocumentDetails(id: number, details: { name: string; filename: string }): Promise<void> {
        return fetchGLPILegacy(`/Document/${id}`, {
            method: 'PUT',
            body: JSON.stringify({
                input: details
            })
        });
    }

    async linkDocument(link: DocumentItem): Promise<{ id: number }> {
        const formattedItemtype = link.itemtype.charAt(0).toUpperCase() + link.itemtype.slice(1);

        return fetchGLPILegacy<{ id: number }>('/Document_Item', {
            method: 'POST',
            body: JSON.stringify({
                input: {
                    documents_id: link.documents_id,
                    items_id: link.items_id,
                    itemtype: formattedItemtype
                }
            })
        });
    }

    async getDocumentById(id: number): Promise<Document> {
        return fetchGLPILegacy<Document>(`/Document/${id}`, {
            method: 'GET',
        });
    }

    async getDocumentsByItem(itemId: number, itemtype: string): Promise<Document[]> {
        const formattedItemtype = itemtype.charAt(0).toUpperCase() + itemtype.slice(1);

        try {
            // Récupérer d'abord tous les liens Document_Item
            const allLinks = await fetchGLPILegacy<DocumentItem[]>('/Document_Item', {
                method: 'GET'
            });

            if (!allLinks || !Array.isArray(allLinks) || allLinks.length === 0) {
                return [];
            }

            // Filtrer les liens correspondant à l'item recherché
            const filteredLinks = allLinks.filter(link =>
                link.items_id === itemId &&
                link.itemtype &&
                link.itemtype.toLowerCase() === formattedItemtype.toLowerCase()
            );

            console.log(`[DocumentService] Documents liés à ${formattedItemtype} #${itemId}:`, filteredLinks);

            if (filteredLinks.length === 0) {
                return [];
            }

            const documents: Document[] = [];
            for (const link of filteredLinks) {
                try {
                    const doc = await this.getDocumentById(link.documents_id);
                    if (doc && doc.id) {
                        documents.push(doc);
                    }
                } catch (err) {
                    console.error(`[DocumentService] Erreur récupération document #${link.documents_id}:`, err);
                }
            }

            return documents;
        } catch (err) {
            console.error(`[DocumentService] Erreur récupération documents pour ${formattedItemtype} #${itemId}:`, err);
            return [];
        }
    }

    async deleteDocument(id: number): Promise<void> {
        return fetchGLPILegacy(`/Document/${id}`, {
            method: 'DELETE',
        });
    }

    async unlinkDocument(documentId: number, itemId: number, itemtype: string): Promise<void> {
        const formattedItemtype = itemtype.charAt(0).toUpperCase() + itemtype.slice(1);

        try {
            const links = await fetchGLPILegacy<DocumentItem[]>(
                `/Document_Item?documents_id=${documentId}&items_id=${itemId}&itemtype=${formattedItemtype}`,
                { method: 'GET' }
            );

            if (links && links.length > 0) {
                for (const link of links) {
                    if (link.id) {
                        await fetchGLPILegacy(`/Document_Item/${link.id}`, {
                            method: 'DELETE',
                        });
                    }
                }
            }
        } catch (err) {
            console.error(`[DocumentService] Erreur suppression liaison:`, err);
            throw err;
        }
    }

    getDocumentUrl(documentId: number): string {
        return `/front/document.send.php?docid=${documentId}`;
    }
}

export const documentService = new DocumentService();