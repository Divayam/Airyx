import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Login() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(form.email, form.password);
    setLoading(false);
    if (result.success) navigate('/dashboard');
    else setError(result.message);
  };

  return (
    <div className="auth-bg min-h-screen flex items-center justify-center px-4">
      {/* Ambient blobs */}
      <div
        className="pointer-events-none fixed top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
        style={{ background: 'radial-gradient(circle, #00D4AA 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none fixed bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-8 blur-3xl"
        style={{ background: 'radial-gradient(circle, #0096FF 0%, transparent 70%)' }}
      />

      <div className="relative w-full max-w-md animate-slide-up">
        {/* Header */}
        <div className="text-center mb-8">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-bg font-bold text-xl mx-auto mb-4"
            style={{
              background: 'linear-gradient(135deg, #00D4AA 0%, #0096FF 100%)',
              boxShadow: '0 4px 24px rgba(0, 212, 170, 0.4)',
            }}
          >
            A
          </div>
          <h1 className="text-3xl font-bold text-text">Welcome back</h1>
          <p className="text-textLight mt-1 text-sm">Sign in to your AIRYX account</p>
        </div>

        {/* Card */}
        <div className="glass-card p-8">
          {error && (
            <div
              className="flex items-center gap-2 p-3 rounded-xl mb-5 text-sm"
              style={{
                background: 'rgba(255, 107, 107, 0.1)',
                border: '1px solid rgba(255, 107, 107, 0.3)',
                color: '#FF6B6B',
              }}
            >
              <span>⚠</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-textLight uppercase tracking-wider mb-2">
                Email
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                className="input-dark"
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-textLight uppercase tracking-wider mb-2">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                className="input-dark"
                onChange={e => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>

        <p className="text-center mt-5 text-sm text-textLight">
          New here?{' '}
          <Link to="/register" className="font-semibold" style={{ color: '#00D4AA' }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
