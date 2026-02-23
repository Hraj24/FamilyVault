import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    HomeIcon,
    FolderIcon,
    UserGroupIcon,
    ShieldExclamationIcon,
    ClipboardDocumentListIcon,
    ArrowRightStartOnRectangleIcon,
} from '@heroicons/react/24/outline';

const navItems = [
    { path: '/dashboard', icon: HomeIcon, label: 'Dashboard' },
    { path: '/vault', icon: FolderIcon, label: 'Document Vault' },
    { path: '/family', icon: UserGroupIcon, label: 'Family' },
    { path: '/emergency', icon: ShieldExclamationIcon, label: 'Emergency' },
    { path: '/audit', icon: ClipboardDocumentListIcon, label: 'Audit Log' },
];

export default function Sidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <aside className="fixed left-0 top-0 h-screen w-64 bg-[var(--color-surface-light)]
      border-r border-[var(--color-border)] flex flex-col z-50">
            {/* Logo */}
            <div className="p-6 border-b border-[var(--color-border)]">
                <h1 className="text-xl font-bold gradient-text">🏠 FamilyVault</h1>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">Secure Document Manager</p>
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
                {/* eslint-disable-next-line no-unused-vars */}
                {navItems.map(({ path, icon: Icon, label }) => (
                    <NavLink
                        key={path}
                        to={path}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${isActive
                                ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary-light)] shadow-sm'
                                : 'text-[var(--color-text-muted)] hover:bg-white/5 hover:text-[var(--color-text)]'
                            }`
                        }
                    >
                        <Icon className="w-5 h-5" />
                        {label}
                    </NavLink>
                ))}
            </nav>

            {/* User section */}
            <div className="p-4 border-t border-[var(--color-border)]">
                <div className="flex items-center gap-3 px-3 py-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
            flex items-center justify-center text-sm font-bold text-white shadow-lg">
                        {user?.firstName?.[0]}{user?.lastName?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{user?.firstName} {user?.lastName}</p>
                        <p className="text-xs text-[var(--color-text-muted)] truncate">{user?.email}</p>
                    </div>
                </div>
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full px-4 py-2.5 mt-2 rounded-xl text-sm
            text-[var(--color-text-muted)] hover:bg-red-500/10 hover:text-red-400
            transition-all duration-200"
                >
                    <ArrowRightStartOnRectangleIcon className="w-5 h-5" />
                    Sign Out
                </button>
            </div>
        </aside>
    );
}
