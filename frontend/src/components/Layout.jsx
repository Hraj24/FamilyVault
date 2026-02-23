import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function Layout() {
    return (
        <div className="min-h-screen bg-[var(--color-surface)]">
            <Sidebar />
            <main className="ml-64 p-8 min-h-screen">
                <Outlet />
            </main>
        </div>
    );
}
