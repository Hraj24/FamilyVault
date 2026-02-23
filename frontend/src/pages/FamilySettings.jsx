import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { familyAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
    UserGroupIcon,
    PlusIcon,
    UserPlusIcon,
    TrashIcon,
} from '@heroicons/react/24/outline';

const ROLES = ['ADMIN', 'MEMBER', 'COLLABORATOR'];
const roleColors = {
    ADMIN: 'bg-indigo-500/20 text-indigo-400',
    MEMBER: 'bg-emerald-500/20 text-emerald-400',
    COLLABORATOR: 'bg-amber-500/20 text-amber-400',
};

export default function FamilySettings() {
    const { user } = useAuth();
    const [families, setFamilies] = useState([]);
    const [selectedFamily, setSelectedFamily] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [showInvite, setShowInvite] = useState(false);
    const [createForm, setCreateForm] = useState({ name: '', description: '' });
    const [inviteForm, setInviteForm] = useState({ email: '', role: 'MEMBER' });

    useEffect(() => { loadFamilies(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const loadFamilies = async () => {
        try {
            const res = await familyAPI.getMyFamilies();
            setFamilies(res.data);
            if (res.data.length > 0 && !selectedFamily) {
                setSelectedFamily(res.data[0]);
            }
        } catch { /* ignore */ } finally { setLoading(false); }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await familyAPI.create(createForm);
            toast.success('Family created!');
            setShowCreate(false);
            setCreateForm({ name: '', description: '' });
            loadFamilies();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    const handleInvite = async (e) => {
        e.preventDefault();
        try {
            await familyAPI.invite({
                familyId: selectedFamily.id,
                email: inviteForm.email,
                role: inviteForm.role,
            });
            toast.success('Invitation sent!');
            setShowInvite(false);
            setInviteForm({ email: '', role: 'MEMBER' });
            const res = await familyAPI.get(selectedFamily.id);
            setSelectedFamily(res.data);
            loadFamilies();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    const _handleRoleChange = async (memberId, userId, newRole) => {
        try {
            await familyAPI.changeRole(selectedFamily.id, { userId, role: newRole });
            toast.success('Role updated');
            const res = await familyAPI.get(selectedFamily.id);
            setSelectedFamily(res.data);
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    const handleRemove = async (userId) => {
        if (!confirm('Remove this member?')) return;
        try {
            await familyAPI.removeMember(selectedFamily.id, userId);
            toast.success('Member removed');
            const res = await familyAPI.get(selectedFamily.id);
            setSelectedFamily(res.data);
            loadFamilies();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    if (loading) return <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
    </div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Family Management</h1>
                    <p className="text-[var(--color-text-muted)] mt-1">Manage your family groups and members</p>
                </div>
                <button onClick={() => setShowCreate(true)} className="btn btn-primary flex items-center gap-2">
                    <PlusIcon className="w-5 h-5" /> Create Family
                </button>
            </div>

            {/* Create modal */}
            {showCreate && (
                <div className="card p-6 border-[var(--color-primary)]/30">
                    <h3 className="text-lg font-semibold mb-4">Create New Family</h3>
                    <form onSubmit={handleCreate} className="space-y-4">
                        <input className="input-field" placeholder="Family name" required
                            value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
                        <input className="input-field" placeholder="Description (optional)"
                            value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
                        <div className="flex gap-3">
                            <button type="submit" className="btn btn-primary">Create</button>
                            <button type="button" onClick={() => setShowCreate(false)} className="btn btn-secondary">Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Families List */}
                <div className="card p-4 space-y-2">
                    <h3 className="text-sm font-semibold text-[var(--color-text-muted)] px-3 py-2">YOUR FAMILIES</h3>
                    {families.map(f => (
                        <button key={f.id} onClick={() => setSelectedFamily(f)}
                            className={`w-full text-left px-4 py-3 rounded-xl transition-all ${selectedFamily?.id === f.id
                                ? 'bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/30'
                                : 'hover:bg-white/5 border border-transparent'}`}>
                            <p className="font-medium">{f.name}</p>
                            <p className="text-xs text-[var(--color-text-muted)]">
                                Code: {f.uniqueCode} · {f.members?.length || 0} members
                            </p>
                        </button>
                    ))}
                </div>

                {/* Family Detail */}
                <div className="lg:col-span-2 space-y-6">
                    {selectedFamily ? (
                        <>
                            <div className="card p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h2 className="text-xl font-bold">{selectedFamily.name}</h2>
                                        <p className="text-sm text-[var(--color-text-muted)]">
                                            Invite code: <code className="px-2 py-0.5 rounded bg-[var(--color-surface)] text-[var(--color-primary-light)]">
                                                {selectedFamily.uniqueCode}</code>
                                        </p>
                                    </div>
                                    <button onClick={() => setShowInvite(true)}
                                        className="btn btn-primary text-sm flex items-center gap-2">
                                        <UserPlusIcon className="w-4 h-4" /> Invite
                                    </button>
                                </div>

                                {showInvite && (
                                    <form onSubmit={handleInvite} className="p-4 rounded-xl bg-[var(--color-surface)]
                    border border-[var(--color-border)] mb-4 space-y-3">
                                        <div className="flex gap-3">
                                            <input className="input-field flex-1" placeholder="Email address" type="email" required
                                                value={inviteForm.email} onChange={e => setInviteForm({ ...inviteForm, email: e.target.value })} />
                                            <select className="input-field w-40"
                                                value={inviteForm.role} onChange={e => setInviteForm({ ...inviteForm, role: e.target.value })}>
                                                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                                            </select>
                                        </div>
                                        <div className="flex gap-3">
                                            <button type="submit" className="btn btn-primary text-sm">Send Invite</button>
                                            <button type="button" onClick={() => setShowInvite(false)} className="btn btn-secondary text-sm">Cancel</button>
                                        </div>
                                    </form>
                                )}

                                {/* Members List */}
                                <div className="space-y-3">
                                    {selectedFamily.members?.map(m => (
                                        <div key={m.id} className="flex items-center gap-4 p-3 rounded-xl
                      bg-[var(--color-surface)] border border-[var(--color-border)]">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
                        flex items-center justify-center text-sm font-bold text-white">
                                                {m.firstName?.[0] || m.email?.[0]?.toUpperCase()}{m.lastName?.[0] || ''}
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-medium text-sm">
                                                    {m.firstName ? `${m.firstName} ${m.lastName}` : m.email}
                                                </p>
                                                <p className="text-xs text-[var(--color-text-muted)]">{m.email}</p>
                                            </div>
                                            <span className={`badge ${roleColors[m.role]}`}>{m.role}</span>
                                            {m.userId !== user?.id && (
                                                <button onClick={() => handleRemove(m.userId)}
                                                    className="p-2 rounded-lg hover:bg-red-500/10 text-[var(--color-text-muted)]
                            hover:text-red-400 transition-all">
                                                    <TrashIcon className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="card p-12 text-center text-[var(--color-text-muted)]">
                            <UserGroupIcon className="w-16 h-16 mx-auto mb-4 opacity-30" />
                            <p>Select a family or create a new one</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
