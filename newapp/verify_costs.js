// Script pour vérifier le calcul des coûts CSV vs le calcul du dashboard
const fs = require('fs');

const csv = fs.readFileSync('c:\\Users\\lovan\\Downloads\\import_Tafita\\import_Tafita\\couts_modele.csv', 'utf-8');
const lines = csv.split(/\r?\n/).filter(l => l.trim());

const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
console.log('Headers:', headers);

// Indices
const numTicketIdx = headers.indexOf('num_ticket');
const durationIdx = headers.indexOf('duration_second');
const timeCostIdx = headers.indexOf('time_cost');
const fixedCostIdx = headers.indexOf('fixed_cost');

console.log(`Indices: numTicket=${numTicketIdx}, duration=${durationIdx}, timeCost=${timeCostIdx}, fixedCost=${fixedCostIdx}`);

// Parse CSV row respecting quotes
function parseCSVRow(row) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
        const char = row[i];
        if (char === '"') {
            if (inQuotes && row[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            result.push(result.length === 0 ? current : current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    return result;
}

// Méthode 1: Calcul simple - Time_Cost + Fixed_Cost (somme directe)
let totalSimple = 0;
// Méthode 2: Calcul Dashboard - (duration/3600) * cost_time + cost_fixed
let totalDashboard = 0;

// Track par ticket
const ticketCosts = {};

let problematicRows = [];

for (let i = 1; i < lines.length; i++) {
    const row = parseCSVRow(lines[i]);
    
    const numTicket = row[numTicketIdx]?.trim();
    if (!numTicket) continue;
    
    // Parse avec remplacement de virgule par point (comme le fait ImportService)
    const durationRaw = (row[durationIdx] || '0').replace(/"/g, '');
    const timeCostRaw = (row[timeCostIdx] || '0').replace(/"/g, '');
    const fixedCostRaw = (row[fixedCostIdx] || '0').replace(/"/g, '');
    
    // ImportService: parseInt pour duration, parseFloat avec replace(',', '.') pour les coûts
    const duration = parseInt(durationRaw.replace(',', '.'), 10);
    const timeCost = parseFloat(timeCostRaw.replace(',', '.'));
    const fixedCost = parseFloat(fixedCostRaw.replace(',', '.'));
    
    // Valeurs réelles (en gardant les décimales pour duration aussi)
    const durationReal = parseFloat(durationRaw.replace(',', '.'));
    
    // Calcul Dashboard: (duration/3600) * cost_time + cost_fixed
    const dashboardCost = (duration / 3600) * timeCost + fixedCost;
    const dashboardCostReal = (durationReal / 3600) * timeCost + fixedCost;
    
    // Calcul simple: time_cost + fixed_cost
    const simpleCost = timeCost + fixedCost;
    
    totalSimple += simpleCost;
    totalDashboard += dashboardCost;
    
    if (Math.abs(dashboardCost - dashboardCostReal) > 0.01) {
        problematicRows.push({
            line: i + 1,
            numTicket,
            durationRaw,
            durationInt: duration,
            durationReal: durationReal,
            timeCost,
            fixedCost,
            dashboardCostInt: dashboardCost,
            dashboardCostReal: dashboardCostReal,
            diff: dashboardCostReal - dashboardCost
        });
    }
    
    if (!ticketCosts[numTicket]) ticketCosts[numTicket] = { simple: 0, dashboard: 0, dashboardReal: 0 };
    ticketCosts[numTicket].simple += simpleCost;
    ticketCosts[numTicket].dashboard += dashboardCost;
    ticketCosts[numTicket].dashboardReal += dashboardCostReal;
}

console.log(`\n=== RÉSULTATS ===`);
console.log(`Total Simple (Time_Cost + Fixed_Cost):`, totalSimple.toFixed(2));
console.log(`Total Dashboard ((duration/3600)*cost_time + cost_fixed):`, totalDashboard.toFixed(2));

// Calculer aussi avec la vraie duration (avec décimales)
let totalDashboardReal = 0;
for (const ticket of Object.values(ticketCosts)) {
    totalDashboardReal += ticket.dashboardReal;
}
console.log(`Total Dashboard avec duration réel (parseFloat):`, totalDashboardReal.toFixed(2));

console.log(`\nDifférence (Simple - Dashboard):`, (totalSimple - totalDashboard).toFixed(2));
console.log(`\nValeur attendue par l'utilisateur: 118 231 782,60`);
console.log(`Valeur affichée dans le dashboard: 118 226 549,84`);
console.log(`Différence attendue: ${(118231782.60 - 118226549.84).toFixed(2)}`);

if (problematicRows.length > 0) {
    console.log(`\n=== LIGNES PROBLÉMATIQUES (parseInt vs parseFloat pour duration) ===`);
    let totalDiff = 0;
    for (const r of problematicRows) {
        console.log(`Ligne ${r.line}: Ticket #${r.numTicket}, duration_raw="${r.durationRaw}", parseInt=${r.durationInt}, parseFloat=${r.durationReal}, timeCost=${r.timeCost}, diff=${r.diff.toFixed(2)}`);
        totalDiff += r.diff;
    }
    console.log(`\nTotal de la différence due à parseInt sur duration: ${totalDiff.toFixed(2)}`);
}

// Vérifier aussi le nombre unique de tickets dans le CSV coûts
const uniqueTickets = new Set(Object.keys(ticketCosts));
console.log(`\n=== INFO ===`);
console.log(`Nombre de lignes de coûts: ${lines.length - 1}`);
console.log(`Nombre de tickets uniques dans les coûts: ${uniqueTickets.size}`);
