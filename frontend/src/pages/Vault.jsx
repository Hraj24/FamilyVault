import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { familyAPI, docAPI } from '../services/api';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import {
    CloudArrowUpIcon,
    DocumentIcon,
    FunnelIcon,
    ArrowDownTrayIcon,
    TrashIcon,
} from '@heroicons/react/24/outline';

const CATEGORIES = ['ALL', 'LEGAL', 'FINANCIAL', 'MEDICAL', 'PERSONAL', 'OTHER'];
const categoryColors = {
    LEGAL: 'badge-legal', FINANCIAL: 'badge-financial',
    MEDICAL: 'badge-medical', PERSONAL: 'badge-personal', OTHER: 'badge-other',
};

export default function Vault() {
    const [searchParams] = useSearchParams();
    const [families, setFamilies] = useState([]);
    const [selectedFamily, setSelectedFamily] = useState(searchParams.get('family') || '');
    const [documents, setDocuments] = useState([]);
    const [filter, setFilter] = useState('ALL');
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [uploadForm, setUploadForm] = useState({
        category: 'OTHER', description: '', expiryDate: ''
    });
    const [showUpload, setShowUpload] = useState(false);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    useEffect(() => {
        loadFamilies();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (selectedFamily) loadDocuments();
    }, [selectedFamily, filter, page]); // eslint-disable-line react-hooks/exhaustive-deps

    const loadFamilies = async () => {
        try {
            const res = await familyAPI.getMyFamilies();
            setFamilies(res.data);
            if (!selectedFamily && res.data.length > 0) {
                setSelectedFamily(res.data[0].id);
            }
        } catch { /* ignore */ } finally { setLoading(false); }
    };

    const loadDocuments = async () => {
        try {
            let res;
            if (filter === 'ALL') {
                res = await docAPI.getByFamily(selectedFamily, page);
            } else {
                res = await docAPI.getByCategory(filter, selectedFamily, page);
            }
            setDocuments(res.data.content || []);
            setTotalPages(res.data.totalPages || 0);
        } catch { /* ignore */ }
    };

    const onDrop = useCallback(async (acceptedFiles) => {
        if (!selectedFamily) { toast.error('Select a family first'); return; }
        setUploading(true);
        for (const file of acceptedFiles) {
            try {
                const formData = new FormData();
                formData.append('file', file);
                formData.append('familyId', selectedFamily);
                formData.append('category', uploadForm.category);
                if (uploadForm.description) formData.append('description', uploadForm.description);
                if (uploadForm.expiryDate) formData.append('expiryDate', uploadForm.expiryDate);
                await docAPI.upload(formData);
                toast.success(`Uploaded: ${file.name}`);
            } catch {
                toast.error(`Failed: ${file.name}`);
            }
        }
        setUploading(false);
        setShowUpload(false);
        loadDocuments();
    }, [selectedFamily, uploadForm]); // eslint-disable-line react-hooks/exhaustive-deps

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf'],
            'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'],
            'application/msword': ['.doc'],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
        },
        maxSize: 10 * 1024 * 1024,
    });

    const handleDownload = async (doc) => {
        try {
            const res = await docAPI.download(doc.id);
            const url = URL.createObjectURL(res.data);
            const a = document.createElement('a');
            a.href = url; a.download = doc.originalFileName;
            a.click(); URL.revokeObjectURL(url);
        } catch { toast.error('Download failed'); }
    };

    const handleDelete = async (doc) => {
        if (!confirm(`Delete "${doc.originalFileName}"?`)) return;
        try {
            await docAPI.delete(doc.id);
            toast.success('Document deleted');
            loadDocuments();
        } catch { toast.error('Delete failed'); }
    };

    const formatSize = (bytes) => {
        if (!bytes) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    };

    if (loading) {
        return <div className="flex items-center justify-center h-96">
            <div className="w-10 h-10 border-4 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
        </div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Document Vault</h1>
                    <p className="text-[var(--color-text-muted)] mt-1">Manage your encrypted documents</p>
                </div>
                <button onClick={() => setShowUpload(!showUpload)} className="btn btn-primary flex items-center gap-2">
                    <CloudArrowUpIcon className="w-5 h-5" />
                    Upload
                </button>
            </div>

            {/* Family Selector */}
            <div className="card p-4">
                <div className="flex flex-wrap items-center gap-4">
                    <label className="text-sm font-medium">Family:</label>
                    <select value={selectedFamily} onChange={(e) => { setSelectedFamily(e.target.value); setPage(0); }}
                        className="input-field w-auto min-w-[200px]">
                        {families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                    <div className="flex-1" />
                    <div className="flex items-center gap-2">
                        <FunnelIcon className="w-4 h-4 text-[var(--color-text-muted)]" />
                        {CATEGORIES.map((c) => (
                            <button key={c} onClick={() => { setFilter(c); setPage(0); }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === c ? 'bg-[var(--color-primary)] text-white' :
                                    'bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-lighter)]'
                                    }`}>{c}</button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Upload Zone */}
            {showUpload && (
                <div className="card p-6 border-dashed border-2 border-[var(--color-primary)]/30">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <select value={uploadForm.category}
                            onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                            className="input-field">
                            {CATEGORIES.filter(c => c !== 'ALL').map(c =>
                                <option key={c} value={c}>{c}</option>)}
                        </select>
                        <input type="text" placeholder="Description (optional)" className="input-field"
                            value={uploadForm.description}
                            onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })} />
                        <input type="date" placeholder="Expiry date" className="input-field"
                            value={uploadForm.expiryDate}
                            onChange={(e) => setUploadForm({ ...uploadForm, expiryDate: e.target.value })} />
                    </div>
                    <div {...getRootProps()} className={`p-8 rounded-xl border-2 border-dashed
            transition-all cursor-pointer text-center ${isDragActive ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10' :
                            'border-[var(--color-border)] hover:border-[var(--color-primary)]/40'}`}>
                        <input {...getInputProps()} />
                        <CloudArrowUpIcon className="w-12 h-12 mx-auto text-[var(--color-text-muted)] mb-3" />
                        {uploading ? (
                            <p className="text-[var(--color-primary)]">Uploading & encrypting...</p>
                        ) : isDragActive ? (
                            <p className="text-[var(--color-primary)]">Drop files here</p>
                        ) : (
                            <>
                                <p className="font-medium">Drag & drop files or click to browse</p>
                                <p className="text-sm text-[var(--color-text-muted)] mt-1">
                                    PDF, PNG, JPG, DOCX · Max 10MB per file
                                </p>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Documents Grid */}
            {documents.length === 0 ? (
                <div className="card p-12 text-center text-[var(--color-text-muted)]">
                    <DocumentIcon className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg font-medium mb-1">No documents yet</p>
                    <p className="text-sm">Upload your first document to get started</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {documents.map((doc) => (
                        <div key={doc.id} className="card p-5 hover:border-[var(--color-primary)]/30 transition-all group">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600
                  flex items-center justify-center flex-shrink-0">
                                    <DocumentIcon className="w-5 h-5 text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-medium text-sm truncate">{doc.originalFileName}</h3>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                        {formatSize(doc.fileSize)} · {new Date(doc.createdAt).toLocaleDateString()}
                                    </p>
                                    <div className="flex items-center gap-2 mt-2">
                                        <span className={`badge ${categoryColors[doc.category] || 'badge-other'}`}>
                                            {doc.category}
                                        </span>
                                        {doc.expiryDate && (
                                            <span className="badge bg-amber-500/20 text-amber-400">
                                                Exp: {doc.expiryDate}
                                            </span>
                                        )}
                                    </div>
                                    {doc.description && (
                                        <p className="text-xs text-[var(--color-text-muted)] mt-2 line-clamp-2">{doc.description}</p>
                                    )}
                                </div>
                            </div>
                            <div className="flex gap-2 mt-4 pt-3 border-t border-[var(--color-border)]">
                                <button onClick={() => handleDownload(doc)}
                                    className="btn btn-secondary text-xs px-3 py-1.5 flex-1">
                                    <ArrowDownTrayIcon className="w-3.5 h-3.5 mr-1" /> Download
                                </button>
                                <button onClick={() => handleDelete(doc)}
                                    className="btn btn-danger text-xs px-3 py-1.5">
                                    <TrashIcon className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                    <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                        className="btn btn-secondary text-sm px-3 py-1.5">Previous</button>
                    <span className="text-sm text-[var(--color-text-muted)]">
                        Page {page + 1} of {totalPages}
                    </span>
                    <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                        className="btn btn-secondary text-sm px-3 py-1.5">Next</button>
                </div>
            )}
        </div>
    );
}
