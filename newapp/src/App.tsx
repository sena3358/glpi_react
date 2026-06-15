import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Home from './pages/Home';
import TestPage from './pages/TestPage';
import TicketList from './pages/backoffice/TicketList';
import TicketDetailPage from './pages/backoffice/TicketDetailPage'; // <-- Importation du composant Détails
import MaintenancePage from './pages/backoffice/MaintenancePage';
import LoginBackOffice from './pages/backoffice/LoginBackOffice';
import { LoginBackoffice } from './services/LoginBackoffice';
import ImportPage from './pages/backoffice/ImportPage';
import DashboardPage from './pages/backoffice/DashboardPage';
import ElementListePage from './pages/frontoffice/ElementListePage';
import TicketFormulaire from './pages/frontoffice/TicketFormulaire';
import FrontOfficeLayout from './layouts/FrontOfficeLayout';
import BackOfficeLayout from './layouts/BackOfficeLayout';
import ElementDetailPage from './pages/frontoffice/ElementDetailPage';
import TicketKanbanPage from './pages/frontoffice/TicketKanbanPage';
import StatutTicketList from './pages/backoffice/StatutTicketList';
import StatutTicketForm from './pages/backoffice/StatutTicketForm';
import CoutTotal from './pages/frontoffice/CoutTotal';

// Protected routes wrapper that checks authentication
const ProtectedRouteBackOffice = () => {
  return LoginBackoffice.isAuthenticated()
    ? <Outlet />
    : <Navigate to="/backoffice/loginBackOffice" replace />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ── Front‑office routes (with FrontNavbar) ──────── */}
        <Route element={<FrontOfficeLayout />}>
          <Route path="/" element={<CoutTotal />} />
          <Route path="/test" element={<TestPage />} />
          <Route path="/frontoffice/elementlist" element={<ElementListePage />} />
          <Route path="/frontoffice/elementdetail/:itemtype/:id" element={<ElementDetailPage />} />
          <Route path="/frontoffice/ticketform" element={<TicketFormulaire />} />
          <Route path="/frontoffice/kanban" element={<TicketKanbanPage />} />
          <Route path="/frontoffice/tickets/:id" element={<TicketDetailPage />} />
        </Route>

        {/* ── Back‑office login (no protection, no navbar) ── */}
        <Route path="/backoffice/loginBackOffice" element={<LoginBackOffice />} />

        {/* ── Protected back‑office routes (with BackNavbar) */}
        <Route element={<ProtectedRouteBackOffice />}>
          <Route element={<BackOfficeLayout />}>
            <Route path="/backoffice/dashboard" element={<DashboardPage />} />
            <Route path="/backoffice/tickets" element={<TicketList />} />

            {/* ── Nouvelle route dynamique pour la consultation d'un ticket ── */}
            <Route path="/backoffice/tickets/:id" element={<TicketDetailPage />} />

            {/* ── Routes pour StatutTicket ── */}
            <Route path="/backoffice/statut-tickets" element={<StatutTicketList />} />
            <Route path="/backoffice/statut-tickets/:id" element={<StatutTicketForm />} />

            <Route path="/backoffice/import" element={<ImportPage />} />
            <Route path="/backoffice/maintenance" element={<MaintenancePage />} />
            <Route path="/backoffice/test" element={<TestPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;