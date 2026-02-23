import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await login(email, password);
            toast.success('Welcome back!');
            navigate('/dashboard');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Left decorative panel */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 via-purple-600 to-cyan-500
        items-center justify-center p-12 relative overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className="absolute rounded-full bg-white/20 animate-float"
                            style={{
                                width: `${60 + i * 40}px`, height: `${60 + i * 40}px`,
                                top: `${15 + i * 15}%`, left: `${10 + i * 12}%`,
                                animationDelay: `${i * 0.7}s`
                            }} />
                    ))}
                </div>
                <div className="relative z-10 text-center">
                    <h1 className="text-5xl font-bold text-white mb-4">🏠 FamilyVault</h1>
                    <p className="text-xl text-white/80 max-w-md">
                        Secure your family's most important documents with enterprise-grade encryption and intelligent organization.
                    </p>
                    <div className="mt-8 flex gap-4 justify-center flex-wrap">
                        {['AES-256 Encryption', 'Role-Based Access', 'Emergency Continuity'].map((f) => (
                            <span key={f} className="px-4 py-2 rounded-full bg-white/15 text-white/90 text-sm backdrop-blur-sm">
                                {f}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right form panel */}
            <div className="flex-1 flex items-center justify-center p-8">
                <div className="w-full max-w-md">
                    <div className="lg:hidden text-center mb-8">
                        <h1 className="text-3xl font-bold gradient-text">🏠 FamilyVault</h1>
                    </div>

                    <div className="card p-8">
                        <h2 className="text-2xl font-bold mb-2">Welcome back</h2>
                        <p className="text-[var(--color-text-muted)] mb-8">Sign in to access your vault</p>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-medium mb-2">Email</label>
                                <input
                                    id="login-email"
                                    type="email"
                                    className="input-field"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">Password</label>
                                <input
                                    id="login-password"
                                    type="password"
                                    className="input-field"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <button
                                id="login-submit"
                                type="submit"
                                disabled={loading}
                                className="btn btn-primary w-full"
                            >
                                {loading ? (
                                    <span className="flex items-center gap-2">
                                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Signing in...
                                    </span>
                                ) : 'Sign In'}
                            </button>
                        </form>

                        <p className="text-center text-sm text-[var(--color-text-muted)] mt-6">
                            Don't have an account?{' '}
                            <Link to="/register" className="text-[var(--color-primary-light)] hover:text-[var(--color-primary)] font-medium">
                                Create one
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
