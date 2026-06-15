import { Outlet } from 'react-router-dom';
import FrontNavbar from '../components/FrontNavbar';

export default function FrontOfficeLayout() {
  return (
    <div className="app-layout">
      <FrontNavbar />
      <main className="app-layout-content">
        <Outlet />
      </main>
    </div>
  );
}
