import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Register() {
    const [form, setForm] = useState({
        firstName: '', lastName: '', email: '', password: '', phoneNumber: ''
    });
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.password.length < 8) {
            toast.error('Password must be at least 8 characters');
            return;
        }
        setLoading(true);
        try {
            await register(form);
            toast.success('Account created! Welcome to FamilyVault');
            navigate('/dashboard');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Left panel */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-600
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
                    <h1 className="text-5xl font-bold text-white mb-4">🛡️ Protect What Matters</h1>
                    <p className="text-xl text-white/80 max-w-md">
                        Create your secure family vault and never worry about losing important documents again.
                    </p>
                    <div className="mt-8 grid grid-cols-2 gap-3 max-w-sm mx-auto">
                        {['📄 Legal', '💰 Financial', '🏥 Medical', '👤 Personal'].map((c) => (
                            <div key={c} className="px-4 py-3 rounded-xl bg-white/15 text-white/90 text-sm
                backdrop-blur-sm text-center">{c}</div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right form */}
            <div className="flex-1 flex items-center justify-center p-8">
                <div className="w-full max-w-md">
                    <div className="lg:hidden text-center mb-8">
                        <h1 className="text-3xl font-bold gradient-text">🏠 FamilyVault</h1>
                    </div>

                    <div className="card p-8">
                        <h2 className="text-2xl font-bold mb-2">Create your account</h2>
                        <p className="text-[var(--color-text-muted)] mb-8">Start securing your family's documents</p>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1.5">First Name</label>
                                    <input id="reg-firstName" name="firstName" className="input-field" placeholder="John"
                                        value={form.firstName} onChange={handleChange} required />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1.5">Last Name</label>
                                    <input id="reg-lastName" name="lastName" className="input-field" placeholder="Doe"
                                        value={form.lastName} onChange={handleChange} required />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1.5">Email</label>
                                <input id="reg-email" name="email" type="email" className="input-field"
                                    placeholder="you@example.com" value={form.email} onChange={handleChange} required />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1.5">Password</label>
                                <input id="reg-password" name="password" type="password" className="input-field"
                                    placeholder="Min 8 characters" value={form.password} onChange={handleChange} required />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1.5">Phone (optional)</label>
                                <input name="phoneNumber" className="input-field" placeholder="+1 234 567 8900"
                                    value={form.phoneNumber} onChange={handleChange} />
                            </div>
                            <button id="reg-submit" type="submit" disabled={loading} className="btn btn-primary w-full mt-2">
                                {loading ? (
                                    <span className="flex items-center gap-2">
                                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Creating account...
                                    </span>
                                ) : 'Create Account'}
                            </button>
                        </form>

                        <p className="text-center text-sm text-[var(--color-text-muted)] mt-6">
                            Already have an account?{' '}
                            <Link to="/login" className="text-[var(--color-primary-light)] hover:text-[var(--color-primary)] font-medium">
                                Sign in
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
