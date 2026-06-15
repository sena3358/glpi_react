import { Outlet } from 'react-router-dom';
import BackNavbar from '../components/BackNavbar';

export default function BackOfficeLayout() {
  return (
    <div className="app-layout backoffice-theme">
      <BackNavbar />
      <main className="app-layout-content">
        <Outlet />
      </main>
    </div>
  );
}
