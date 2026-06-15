import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import '../assets/css/navbar.css';

export default function FrontNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <button
        className="nav-mobile-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle menu"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {mobileOpen ? (
            <>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </>
          ) : (
            <>
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </>
          )}
        </svg>
      </button>

      <aside className={`sidebar sidebar-front ${mobileOpen ? 'nav-open' : ''}`}>
        <Link to="/" className="nav-brand" onClick={() => setMobileOpen(false)}>
          <span className="nav-brand-icon">G</span>
          GLPI
        </Link>

        <nav className="nav-links">
          <ul>
            {/* <li>
              <NavLink to="/" end onClick={() => setMobileOpen(false)}>
                <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                Accueil
              </NavLink>
            </li> */}
            <li>
              <NavLink to="/frontoffice/elementlist" onClick={() => setMobileOpen(false)}>
                <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                </svg>
                Éléments
              </NavLink>
            </li>
            <li>
              <NavLink to="/frontoffice/ticketform" onClick={() => setMobileOpen(false)}>
                <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="12" y1="18" x2="12" y2="12" />
                  <line x1="9" y1="15" x2="15" y2="15" />
                </svg>
                Nouveau Ticket
              </NavLink>
            </li>

            <li>
              <NavLink to="/frontoffice/kanban" onClick={() => setMobileOpen(false)}>
                <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                </svg>
                Tableau Kanban
              </NavLink>
            </li>

            <li>
              <NavLink to="/backoffice/loginBackOffice" onClick={() => setMobileOpen(false)}>
                <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Accès Back‑Office
              </NavLink>
            </li>
          </ul>
        </nav>
      </aside>
    </>
  );
}
