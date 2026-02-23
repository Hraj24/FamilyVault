import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { familyAPI, docAPI, emergencyAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
    FolderIcon,
    UserGroupIcon,
    ShieldCheckIcon,
    DocumentPlusIcon,
    ClockIcon,
    ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline';

export default function Dashboard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [families, setFamilies] = useState([]);
    const [stats, setStats] = useState({ documents: 0, members: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        try {
            const res = await familyAPI.getMyFamilies();
            const familyList = res.data;
            setFamilies(familyList);

            let totalDocs = 0;
            let totalMembers = 0;
            for (const f of familyList) {
                totalMembers += f.members?.length || 0;
                try {
                    const docRes = await docAPI.getByFamily(f.id, 0, 1);
                    totalDocs += docRes.data.totalElements || 0;
                } catch { /* ignore individual doc count failures */ }
            }
            setStats({ documents: totalDocs, members: totalMembers });
        } catch {
            // New user with no families yet
            setFamilies([]);
        } finally {
            setLoading(false);
        }
    };

    const handleCheckin = async () => {
        try {
            await emergencyAPI.checkin();
            toast.success('Check-in successful!');
        } catch {
            toast.error('Check-in failed');
        }
    };

    const statCards = [
        {
            label: 'Total Documents', value: stats.documents, icon: FolderIcon,
            gradient: 'from-blue-500 to-indigo-600'
        },
        {
            label: 'Family Members', value: stats.members, icon: UserGroupIcon,
            gradient: 'from-emerald-500 to-teal-600'
        },
        {
            label: 'Family Groups', value: families.length, icon: ShieldCheckIcon,
            gradient: 'from-purple-500 to-pink-600'
        },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="w-10 h-10 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">
                        Welcome back, <span className="gradient-text">{user?.firstName}</span>
                    </h1>
                    <p className="text-[var(--color-text-muted)] mt-1">Here's an overview of your family vault</p>
                </div>
                <button onClick={handleCheckin}
                    className="btn btn-secondary flex items-center gap-2">
                    <ClockIcon className="w-4 h-4" />
                    Check In
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* eslint-disable-next-line no-unused-vars */}
                {statCards.map(({ label, value, icon: Icon, gradient }) => (
                    <div key={label} className="card p-6 hover:border-[var(--color-primary)]/30
            transition-all duration-300 group cursor-pointer">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-[var(--color-text-muted)]">{label}</p>
                                <p className="text-3xl font-bold mt-1">{value}</p>
                            </div>
                            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient}
                flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                                <Icon className="w-6 h-6 text-white" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="card p-6">
                <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button onClick={() => navigate('/vault')}
                        className="flex items-center gap-3 p-4 rounded-xl bg-[var(--color-surface)]
              border border-[var(--color-border)] hover:border-[var(--color-primary)]/40
              hover:bg-[var(--color-primary)]/5 transition-all group">
                        <DocumentPlusIcon className="w-8 h-8 text-[var(--color-primary)] group-hover:scale-110 transition-transform" />
                        <div className="text-left">
                            <p className="font-medium text-sm">Upload Document</p>
                            <p className="text-xs text-[var(--color-text-muted)]">Add to your vault</p>
                        </div>
                    </button>
                    <button onClick={() => navigate('/family')}
                        className="flex items-center gap-3 p-4 rounded-xl bg-[var(--color-surface)]
              border border-[var(--color-border)] hover:border-emerald-500/40
              hover:bg-emerald-500/5 transition-all group">
                        <UserGroupIcon className="w-8 h-8 text-emerald-400 group-hover:scale-110 transition-transform" />
                        <div className="text-left">
                            <p className="font-medium text-sm">Manage Family</p>
                            <p className="text-xs text-[var(--color-text-muted)]">Members & roles</p>
                        </div>
                    </button>
                    <button onClick={() => navigate('/emergency')}
                        className="flex items-center gap-3 p-4 rounded-xl bg-[var(--color-surface)]
              border border-[var(--color-border)] hover:border-orange-500/40
              hover:bg-orange-500/5 transition-all group">
                        <ShieldCheckIcon className="w-8 h-8 text-orange-400 group-hover:scale-110 transition-transform" />
                        <div className="text-left">
                            <p className="font-medium text-sm">Emergency Settings</p>
                            <p className="text-xs text-[var(--color-text-muted)]">Configure nominee</p>
                        </div>
                    </button>
                    <button onClick={() => navigate('/audit')}
                        className="flex items-center gap-3 p-4 rounded-xl bg-[var(--color-surface)]
              border border-[var(--color-border)] hover:border-purple-500/40
              hover:bg-purple-500/5 transition-all group">
                        <ArrowTrendingUpIcon className="w-8 h-8 text-purple-400 group-hover:scale-110 transition-transform" />
                        <div className="text-left">
                            <p className="font-medium text-sm">Activity Log</p>
                            <p className="text-xs text-[var(--color-text-muted)]">View history</p>
                        </div>
                    </button>
                </div>
            </div>

            {/* Families List */}
            <div className="card p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold">Your Families</h2>
                    <button onClick={() => navigate('/family')} className="btn btn-primary text-sm px-3 py-2">
                        + Create Family
                    </button>
                </div>
                {families.length === 0 ? (
                    <div className="text-center py-12 text-[var(--color-text-muted)]">
                        <UserGroupIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No families yet. Create one to get started!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {families.map((f) => (
                            <div key={f.id}
                                className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]
                  hover:border-[var(--color-primary)]/30 transition-all cursor-pointer"
                                onClick={() => navigate(`/vault?family=${f.id}`)}>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="font-semibold">{f.name}</h3>
                                        <p className="text-sm text-[var(--color-text-muted)]">
                                            Code: {f.uniqueCode} · {f.members?.length || 0} members
                                        </p>
                                    </div>
                                    <span className="badge bg-[var(--color-primary)]/20 text-[var(--color-primary-light)]">
                                        Active
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
