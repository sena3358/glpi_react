/* eslint-disable @typescript-eslint/no-unused-vars */
import { useState, useRef, useEffect } from 'react';
import { ImportService } from '../../services/ImportService';
import type { ImportProgress } from '../../services/ImportService';

interface FileInfo {
    file: File;
    name: string;
    size: string;
    rows?: number;
}

export default function ImportPage() {
    const [csv1, setCsv1] = useState<FileInfo | null>(null);
    const [csv2, setCsv2] = useState<FileInfo | null>(null);
    const [csv3, setCsv3] = useState<FileInfo | null>(null);
    const [zip, setZip] = useState<FileInfo | null>(null);
    const [importStatus, setImportStatus] = useState<'idle' | 'importing' | 'success' | 'error' | 'rollingback'>('idle');
    const [progress, setProgress] = useState<ImportProgress>({
        percentage: 0,
        currentStep: '',
        logs: []
    });
    const [logFilter, setLogFilter] = useState<'all' | 'success' | 'error' | 'info'>('all');
    const consoleEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (consoleEndRef.current) {
            consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [progress.logs]);

    const formatBytes = (bytes: number): string => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = 2;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    };

    const getCSVRowCount = (file: File): Promise<number> => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target?.result as string;
                if (!text) {
                    resolve(0);
                    return;
                }
                const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
                resolve(Math.max(0, lines.length - 1));
            };
            reader.readAsText(file);
        });
    };

    const handleFileChange = async (
        e: React.ChangeEvent<HTMLInputElement>,
        type: 'csv1' | 'csv2' | 'csv3' | 'zip'
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const info: FileInfo = {
            file,
            name: file.name,
            size: formatBytes(file.size)
        };

        if (type !== 'zip') {
            info.rows = await getCSVRowCount(file);
        }

        if (type === 'csv1') setCsv1(info);
        if (type === 'csv2') setCsv2(info);
        if (type === 'csv3') setCsv3(info);
        if (type === 'zip') setZip(info);
    };

    const startImport = async () => {
        if (!csv1) return;

        setImportStatus('importing');
        setProgress({ percentage: 0, currentStep: 'Validation des fichiers...', logs: [] });

        const readAsText = (file: File): Promise<string> => {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target?.result as string || '');
                reader.readAsText(file);
            });
        };

        const csv1Content = await readAsText(csv1.file);
        const csv2Content = csv2 ? await readAsText(csv2.file) : '';
        const csv3Content = csv3 ? await readAsText(csv3.file) : '';

        const initialLogs: { type: 'info' | 'success' | 'warning' | 'error'; message: string; timestamp: string }[] = [];
        const addInitLog = (type: 'info' | 'success' | 'warning' | 'error', message: string) => {
            initialLogs.push({
                type,
                message,
                timestamp: new Date().toLocaleTimeString()
            });
            setProgress(prev => ({
                ...prev,
                logs: [...initialLogs]
            }));
        };

        addInitLog('info', 'Début de la validation des fichiers CSV...');

        const parsedCsv1 = ImportService.parseCSV(csv1Content);
        const val1 = ImportService.validateCSV('fichier1', parsedCsv1);
        if (!val1.valid) {
            addInitLog('error', 'Échec de validation pour le fichier Matériels :');
            val1.errors.forEach(err => addInitLog('error', `  - ${err}`));
            setImportStatus('error');
            return;
        }
        addInitLog('success', 'Fichier Matériels validé.');

        if (csv2) {
            const parsedCsv2 = ImportService.parseCSV(csv2Content);
            const val2 = ImportService.validateCSV('fichier2', parsedCsv2);
            if (!val2.valid) {
                addInitLog('error', 'Échec de validation pour le fichier Tickets :');
                val2.errors.forEach(err => addInitLog('error', `  - ${err}`));
                setImportStatus('error');
                return;
            }
            addInitLog('success', 'Fichier Tickets validé.');
        }

        if (csv3) {
            const parsedCsv3 = ImportService.parseCSV(csv3Content);
            const val3 = ImportService.validateCSV('fichier3', parsedCsv3);
            if (!val3.valid) {
                addInitLog('error', 'Échec de validation pour le fichier Coûts :');
                val3.errors.forEach(err => addInitLog('error', `  - ${err}`));
                setImportStatus('error');
                return;
            }
            addInitLog('success', 'Fichier Coûts validé.');
        }

        addInitLog('success', 'Tous les fichiers sont valides. Lancement de l\'importation...');

        const success = await ImportService.executeImport(
            csv1Content,
            csv2Content,
            csv3Content,
            zip ? zip.file : null,
            (prog) => {
                setProgress(prog);
            }
        );

        setImportStatus(success ? 'success' : 'error');
    };

    const triggerRollback = async () => {
        if (!window.confirm("Êtes-vous sûr de vouloir réinitialiser les données importées ? Cette action est irréversible.")) {
            return;
        }

        setImportStatus('rollingback');
        setProgress(prev => ({
            ...prev,
            percentage: 0,
            currentStep: 'Réinitialisation...'
        }));

        try {
            await ImportService.executeRollback((msg, percent, logType) => {
                setProgress(prev => {
                    const newLogs = [...prev.logs];
                    if (msg) {
                        newLogs.push({
                            type: logType || 'info',
                            message: msg,
                            timestamp: new Date().toLocaleTimeString()
                        });
                    }
                    return {
                        percentage: percent,
                        currentStep: msg,
                        logs: newLogs
                    };
                });
            });
            setImportStatus('idle');
            setCsv1(null);
            setCsv2(null);
            setCsv3(null);
            setZip(null);
            alert("Base de données réinitialisée.");
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : String(err);
            alert(`Erreur: ${errMsg}`);
            setImportStatus('error');
        }
    };

    const filteredLogs = progress.logs.filter(log => {
        if (logFilter === 'all') return true;
        return log.type === logFilter;
    });

    return (
        <div className="import-page bo-content">
            <div className="import-card">
                <div className="import-header">
                    <h1>Importation GLPI</h1>
                    <p>Téléversez les fichiers CSV et l'archive ZIP pour alimenter la base GLPI.</p>
                </div>

                {importStatus === 'idle' && (
                    <>
                        <div className="dropzone-grid">
                            <div className={`dropzone-card ${csv1 ? 'selected' : ''}`}>
                                <input
                                    type="file"
                                    id="csv1-input"
                                    accept=".csv"
                                    onChange={(e) => handleFileChange(e, 'csv1')}
                                    style={{ display: 'none' }}
                                />
                                <label htmlFor="csv1-input" className="dropzone-label">
                                    <h3>Matériels (CSV) <span className="required">*</span></h3>
                                    {csv1 ? (
                                        <div className="file-info">
                                            <p>{csv1.name}</p>
                                            <p>{csv1.size} • {csv1.rows} lignes</p>
                                        </div>
                                    ) : (
                                        <p>Cliquez ou glissez un fichier CSV</p>
                                    )}
                                </label>
                            </div>

                            <div className={`dropzone-card ${csv2 ? 'selected' : ''}`}>
                                <input
                                    type="file"
                                    id="csv2-input"
                                    accept=".csv"
                                    onChange={(e) => handleFileChange(e, 'csv2')}
                                    style={{ display: 'none' }}
                                />
                                <label htmlFor="csv2-input" className="dropzone-label">
                                    <h3>Tickets (CSV)</h3>
                                    {csv2 ? (
                                        <div className="file-info">
                                            <p>{csv2.name}</p>
                                            <p>{csv2.size} • {csv2.rows} lignes</p>
                                        </div>
                                    ) : (
                                        <p>Optionnel</p>
                                    )}
                                </label>
                            </div>

                            <div className={`dropzone-card ${csv3 ? 'selected' : ''}`}>
                                <input
                                    type="file"
                                    id="csv3-input"
                                    accept=".csv"
                                    onChange={(e) => handleFileChange(e, 'csv3')}
                                    style={{ display: 'none' }}
                                />
                                <label htmlFor="csv3-input" className="dropzone-label">
                                    <h3>Coûts (CSV)</h3>
                                    {csv3 ? (
                                        <div className="file-info">
                                            <p>{csv3.name}</p>
                                            <p>{csv3.size} • {csv3.rows} lignes</p>
                                        </div>
                                    ) : (
                                        <p>Optionnel</p>
                                    )}
                                </label>
                            </div>

                            <div className={`dropzone-card ${zip ? 'selected' : ''}`}>
                                <input
                                    type="file"
                                    id="zip-input"
                                    accept=".zip"
                                    onChange={(e) => handleFileChange(e, 'zip')}
                                    style={{ display: 'none' }}
                                />
                                <label htmlFor="zip-input" className="dropzone-label">
                                    <h3>Images (ZIP)</h3>
                                    {zip ? (
                                        <div className="file-info">
                                            <p>{zip.name}</p>
                                            <p>{zip.size}</p>
                                        </div>
                                    ) : (
                                        <p>Optionnel</p>
                                    )}
                                </label>
                            </div>
                        </div>

                        <div className="action-row">
                            <button
                                className="btn-primary"
                                disabled={!csv1}
                                onClick={startImport}
                            >
                                Lancer l'importation
                            </button>
                        </div>
                    </>
                )}

                {importStatus !== 'idle' && (
                    <div className="progress-panel">
                        <div className="progress-info">
                            <span>{progress.currentStep}</span>
                            <span>{progress.percentage}%</span>
                        </div>

                        <div className="progress-bar">
                            <div
                                className={`progress-fill ${importStatus}`}
                                style={{ width: `${progress.percentage}%` }}
                            ></div>
                        </div>

                        <div className="console">
                            <div className="console-header">
                                <span>Logs</span>
                                <div className="console-filters">
                                    <button className={logFilter === 'all' ? 'active' : ''} onClick={() => setLogFilter('all')}>Tout</button>
                                    <button className={logFilter === 'success' ? 'active' : ''} onClick={() => setLogFilter('success')}>Succès</button>
                                    <button className={logFilter === 'error' ? 'active' : ''} onClick={() => setLogFilter('error')}>Erreurs</button>
                                    <button className={logFilter === 'info' ? 'active' : ''} onClick={() => setLogFilter('info')}>Infos</button>
                                </div>
                            </div>
                            <div className="console-body">
                                {filteredLogs.length === 0 ? (
                                    <div>Aucun log...</div>
                                ) : (
                                    filteredLogs.map((log, index) => (
                                        <div key={index} className={`log-line ${log.type}`}>
                                            <span>[{log.timestamp}]</span>
                                            <span>{log.message}</span>
                                        </div>
                                    ))
                                )}
                                <div ref={consoleEndRef}></div>
                            </div>
                        </div>

                        {importStatus === 'success' && (
                            <div className="status success">
                                <h2>Importation réussie</h2>
                                <p>Les données ont été importées dans GLPI.</p>
                                <button onClick={() => setImportStatus('idle')}>Nouvel import</button>
                            </div>
                        )}

                        {importStatus === 'error' && (
                            <div className="status error">
                                <h2>Échec de l'importation</h2>
                                <p>Le traitement s'est interrompu.</p>
                                <div className="error-actions">
                                    <button className="btn-danger" onClick={triggerRollback}>Réinitialiser</button>
                                    <button onClick={() => setImportStatus('idle')}>Retour</button>
                                </div>
                            </div>
                        )}

                        {importStatus === 'rollingback' && (
                            <div className="status info">
                                <h2>Réinitialisation en cours...</h2>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <style>{`
                .import-page {
                    max-width: 1000px;
                    margin: 0 auto;
                }
                .import-card {
                    background: #1e1e2a;
                    border-radius: 12px;
                    padding: 32px;
                    border: 1px solid #2d2d3a;
                }
                .import-header {
                    margin-bottom: 32px;
                    text-align: center;
                }
                .import-header h1 {
                    margin: 0 0 8px 0;
                    font-size: 28px;
                    color: #e5e7eb;
                }
                .import-header p {
                    margin: 0;
                    color: #9ca3af;
                    font-size: 14px;
                }
                .required {
                    color: #ef4444;
                }
                .dropzone-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 20px;
                    margin-bottom: 32px;
                }
                @media (max-width: 768px) {
                    .dropzone-grid {
                        grid-template-columns: 1fr;
                    }
                }
                .dropzone-card {
                    background: #14151a;
                    border: 2px dashed #2d2d3a;
                    border-radius: 12px;
                    padding: 20px;
                    text-align: center;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .dropzone-card:hover {
                    border-color: #3b82f6;
                }
                .dropzone-card.selected {
                    border-color: #10b981;
                    background: rgba(16, 185, 129, 0.05);
                }
                .dropzone-label {
                    cursor: pointer;
                    display: block;
                    width: 100%;
                }
                .dropzone-label h3 {
                    margin: 0 0 12px 0;
                    font-size: 16px;
                    font-weight: 500;
                    color: #e5e7eb;
                }
                .dropzone-label p {
                    margin: 0;
                    font-size: 13px;
                    color: #6b7280;
                }
                .file-info p {
                    margin: 4px 0;
                    color: #d1d5db;
                }
                .action-row {
                    display: flex;
                    justify-content: center;
                }
                .btn-primary {
                    background: #3b82f6;
                    color: white;
                    border: none;
                    padding: 12px 32px;
                    border-radius: 8px;
                    font-size: 16px;
                    font-weight: 500;
                    cursor: pointer;
                }
                .btn-primary:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                .btn-primary:hover:not(:disabled) {
                    background: #2563eb;
                }
                .progress-panel {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .progress-info {
                    display: flex;
                    justify-content: space-between;
                    font-size: 14px;
                    color: #e5e7eb;
                }
                .progress-bar {
                    width: 100%;
                    height: 8px;
                    background: #2d2d3a;
                    border-radius: 4px;
                    overflow: hidden;
                }
                .progress-fill {
                    height: 100%;
                    background: #3b82f6;
                    transition: width 0.3s;
                }
                .progress-fill.rollingback {
                    background: #f59e0b;
                }
                .console {
                    background: #0d0e12;
                    border: 1px solid #2d2d3a;
                    border-radius: 8px;
                    overflow: hidden;
                }
                .console-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px 16px;
                    background: #16171d;
                    border-bottom: 1px solid #2d2d3a;
                    font-size: 12px;
                    color: #9ca3af;
                }
                .console-filters {
                    display: flex;
                    gap: 8px;
                }
                .console-filters button {
                    background: none;
                    border: none;
                    color: #6b7280;
                    font-size: 11px;
                    padding: 4px 8px;
                    border-radius: 4px;
                    cursor: pointer;
                }
                .console-filters button:hover {
                    color: #e5e7eb;
                }
                .console-filters button.active {
                    color: #3b82f6;
                    background: rgba(59, 130, 246, 0.1);
                }
                .console-body {
                    height: 250px;
                    overflow-y: auto;
                    padding: 16px;
                    font-family: monospace;
                    font-size: 12px;
                    line-height: 1.5;
                }
                .log-line {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 6px;
                }
                .log-line.info { color: #3b82f6; }
                .log-line.success { color: #10b981; }
                .log-line.warning { color: #f59e0b; }
                .log-line.error { color: #ef4444; }
                .status {
                    padding: 24px;
                    border-radius: 8px;
                    text-align: center;
                }
                .status.success {
                    background: rgba(16, 185, 129, 0.1);
                    border: 1px solid #10b981;
                    color: #10b981;
                }
                .status.error {
                    background: rgba(239, 68, 68, 0.1);
                    border: 1px solid #ef4444;
                    color: #ef4444;
                }
                .status.info {
                    background: rgba(245, 158, 11, 0.1);
                    border: 1px solid #f59e0b;
                    color: #f59e0b;
                }
                .status h2 {
                    margin: 0 0 8px 0;
                    font-size: 18px;
                }
                .status p {
                    margin: 0 0 16px 0;
                }
                .status button {
                    background: none;
                    border: 1px solid currentColor;
                    padding: 8px 20px;
                    border-radius: 6px;
                    cursor: pointer;
                    font-size: 14px;
                }
                .error-actions {
                    display: flex;
                    gap: 12px;
                    justify-content: center;
                }
                .btn-danger {
                    background: #ef4444;
                    color: white;
                    border: none;
                    padding: 8px 20px;
                    border-radius: 6px;
                    cursor: pointer;
                }
                @media (prefers-color-scheme: light) {
                    .import-card { background: #ffffff; border-color: #e5e7eb; }
                    .import-header h1 { color: #111827; }
                    .import-header p { color: #6b7280; }
                    .dropzone-card { background: #f9fafb; border-color: #d1d5db; }
                    .dropzone-label h3 { color: #111827; }
                    .file-info p { color: #374151; }
                    .progress-info { color: #111827; }
                    .progress-bar { background: #e5e7eb; }
                    .console { background: #f3f4f6; border-color: #d1d5db; }
                    .console-header { background: #e5e7eb; color: #6b7280; }
                }
            `}</style>
        </div>
    );
}