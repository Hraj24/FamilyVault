import { useState, useEffect } from 'react';
import { familyAPI, auditAPI } from '../services/api';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';

const actionColors = {
    USER_LOGIN: 'text-blue-400', USER_REGISTERED: 'text-emerald-400',
    DOCUMENT_UPLOADED: 'text-indigo-400', DOCUMENT_VIEWED: 'text-cyan-400',
    DOCUMENT_DOWNLOADED: 'text-purple-400', DOCUMENT_DELETED: 'text-red-400',
    FAMILY_CREATED: 'text-emerald-400', MEMBER_INVITED: 'text-amber-400',
    MEMBER_REMOVED: 'text-red-400', MEMBER_ROLE_CHANGED: 'text-orange-400',
    EMERGENCY_CHECKIN: 'text-teal-400', EMERGENCY_NOMINEE_NOTIFIED: 'text-red-400',
};

export default function AuditLog() {
    const [families, setFamilies] = useState([]);
    const [selectedFamily, setSelectedFamily] = useState('');
    const [logs, setLogs] = useState([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadFamilies(); }, []);  
    useEffect(() => { if (selectedFamily) loadLogs(); }, [selectedFamily, page]); // eslint-disable-line react-hooks/exhaustive-deps

    const loadFamilies = async () => {
        try {
            const res = await familyAPI.getMyFamilies();
            setFamilies(res.data);
            if (res.data.length > 0) setSelectedFamily(res.data[0].id);
        } catch { /* ignore */ } finally { setLoading(false); }
    };

    const loadLogs = async () => {
        try {
            const res = await auditAPI.getLogs(selectedFamily, page);
            setLogs(res.data.content || []);
            setTotalPages(res.data.totalPages || 0);
        } catch { /* ignore */ }
    };

    if (loading) return <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" /></div>;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Audit Log</h1>
                <p className="text-[var(--color-text-muted)] mt-1">Complete activity history</p>
            </div>

            <div className="card p-4 flex items-center gap-4">
                <label className="text-sm font-medium">Family:</label>
                <select value={selectedFamily} onChange={(e) => { setSelectedFamily(e.target.value); setPage(0); }}
                    className="input-field w-auto min-w-[200px]">
                    {families.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
            </div>

            <div className="card overflow-hidden">
                {logs.length === 0 ? (
                    <div className="text-center py-12 text-[var(--color-text-muted)]">
                        <ClipboardDocumentListIcon className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p>No audit logs yet</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="text-left text-xs text-[var(--color-text-muted)] uppercase tracking-wider border-b border-[var(--color-border)]">
                                    <th className="px-6 py-4">Timestamp</th>
                                    <th className="px-6 py-4">Action</th>
                                    <th className="px-6 py-4">Entity</th>
                                    <th className="px-6 py-4">Details</th>
                                    <th className="px-6 py-4">IP Address</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--color-border)]">
                                {logs.map(log => (
                                    <tr key={log.id} className="hover:bg-white/5 transition-colors">
                                        <td className="px-6 py-3 text-sm whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                                        <td className="px-6 py-3">
                                            <span className={`text-sm font-medium ${actionColors[log.action] || 'text-gray-400'}`}>
                                                {log.action?.replace(/_/g, ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-sm text-[var(--color-text-muted)]">{log.entityType || '—'}</td>
                                        <td className="px-6 py-3 text-sm text-[var(--color-text-muted)] max-w-xs truncate">{log.details || '—'}</td>
                                        <td className="px-6 py-3 text-sm text-[var(--color-text-muted)]">{log.ipAddress || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                    <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                        className="btn btn-secondary text-sm px-3 py-1.5">Previous</button>
                    <span className="text-sm text-[var(--color-text-muted)]">Page {page + 1} of {totalPages}</span>
                    <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                        className="btn btn-secondary text-sm px-3 py-1.5">Next</button>
                </div>
            )}
        </div>
    );
}
