import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { familyAPI, emergencyAPI } from '../services/api';
import toast from 'react-hot-toast';
import { ShieldCheckIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

const statusColors = {
    ACTIVE: 'text-emerald-400 bg-emerald-500/20',
    INACTIVITY_DETECTED: 'text-amber-400 bg-amber-500/20',
    CHECKIN_PENDING: 'text-orange-400 bg-orange-500/20',
    NOMINEE_NOTIFIED: 'text-red-400 bg-red-500/20',
    ACCESS_GRANTED: 'text-indigo-400 bg-indigo-500/20',
};

export default function EmergencySettings() {
    useAuth();
    const [families, setFamilies] = useState([]);
    const [selectedFamily, setSelectedFamily] = useState('');
    const [config, setConfig] = useState(null);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ nomineeName: '', nomineeEmail: '', nomineePhone: '' });

    useEffect(() => { loadFamilies(); }, []);  
    useEffect(() => { if (selectedFamily) loadConfig(); }, [selectedFamily]); // eslint-disable-line react-hooks/exhaustive-deps

    const loadFamilies = async () => {
        try {
            const res = await familyAPI.getMyFamilies();
            setFamilies(res.data);
            if (res.data.length > 0) setSelectedFamily(res.data[0].id);
        } catch { /* ignore */ } finally { setLoading(false); }
    };

    const loadConfig = async () => {
        try {
            const res = await emergencyAPI.getConfig(selectedFamily);
            setConfig(res.data);
            setForm({ nomineeName: res.data.nomineeName || '', nomineeEmail: res.data.nomineeEmail || '', nomineePhone: res.data.nomineePhone || '' });
        } catch { setConfig(null); setForm({ nomineeName: '', nomineeEmail: '', nomineePhone: '' }); }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            const res = await emergencyAPI.configure({ familyId: selectedFamily, ...form });
            setConfig(res.data);
            toast.success('Emergency settings saved!');
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    const handleCheckin = async () => {
        try { await emergencyAPI.checkin(); toast.success('Check-in successful!'); loadConfig(); }
        catch { toast.error('Check-in failed'); }
    };

    if (loading) return <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" /></div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Emergency Continuity</h1>
                    <p className="text-[var(--color-text-muted)] mt-1">Configure emergency access for your vault</p>
                </div>
                <button onClick={handleCheckin} className="btn btn-primary flex items-center gap-2">
                    <CheckCircleIcon className="w-5 h-5" /> Check In Now
                </button>
            </div>

            <div className="card p-5 border-[var(--color-primary)]/30 bg-[var(--color-primary)]/5">
                <div className="flex items-start gap-3">
                    <ShieldCheckIcon className="w-6 h-6 text-[var(--color-primary)] flex-shrink-0" />
                    <p className="text-sm text-[var(--color-text-muted)]">
                        If inactive for 45 days, we send confirmation emails. After 3 failed check-ins, your nominee is notified for read-only access via two-step approval.
                    </p>
                </div>
            </div>

            <div className="card p-4">
                <label className="text-sm font-medium mr-3">Family:</label>
                <select value={selectedFamily} onChange={(e) => setSelectedFamily(e.target.value)} className="input-field w-auto min-w-[200px]">
                    {families.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-6">
                    <h2 className="text-lg font-semibold mb-4">Nominee Configuration</h2>
                    <form onSubmit={handleSave} className="space-y-4">
                        <div><label className="block text-sm font-medium mb-1.5">Name</label>
                            <input className="input-field" required value={form.nomineeName} onChange={e => setForm({ ...form, nomineeName: e.target.value })} /></div>
                        <div><label className="block text-sm font-medium mb-1.5">Email</label>
                            <input type="email" className="input-field" required value={form.nomineeEmail} onChange={e => setForm({ ...form, nomineeEmail: e.target.value })} /></div>
                        <div><label className="block text-sm font-medium mb-1.5">Phone</label>
                            <input className="input-field" value={form.nomineePhone} onChange={e => setForm({ ...form, nomineePhone: e.target.value })} /></div>
                        <button type="submit" className="btn btn-primary w-full">Save</button>
                    </form>
                </div>

                <div className="card p-6">
                    <h2 className="text-lg font-semibold mb-4">Status</h2>
                    {config ? (
                        <div className="space-y-3">
                            {[
                                ['Status', <span className={`badge ${statusColors[config.status] || ''}`}>{config.status?.replace(/_/g, ' ')}</span>],
                                ['Threshold', `${config.inactivityThresholdDays} days`],
                                ['Check-ins', `${config.checkinAttempts} / ${config.maxCheckinAttempts}`],
                            ].map(([label, val]) => (
                                <div key={label} className="flex justify-between p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                                    <span className="text-sm text-[var(--color-text-muted)]">{label}</span>
                                    <span className="font-semibold text-sm">{val}</span>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-center text-[var(--color-text-muted)] py-8">No configuration found</p>}
                </div>
            </div>
        </div>
    );
}
