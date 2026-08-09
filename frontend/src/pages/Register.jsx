import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const CONDITIONS = [
  { label: "Asthma", icon: "🫁" },
  { label: "Cardiovascular diseases", icon: "❤️" },
  { label: "Neurological disorders", icon: "🧠" },
  { label: "Post-stroke complications", icon: "⚡" },
  { label: "Parkinson's disease", icon: "🤝" },
  { label: "Depression", icon: "🌧️" },
];

export default function Register() {
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '', email: '', password: '', date_of_birth: '', gender: '', conditions: []
  });
  const [msg, setMsg] = useState({ text: '', isError: false });
  const [loading, setLoading] = useState(false);

  const toggle = (c) => setForm(p => ({
    ...p,
    conditions: p.conditions.includes(c)
      ? p.conditions.filter(x => x !== c)
      : [...p.conditions, c]
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.conditions.length === 0) return setMsg({ text: 'Select at least one condition to monitor', isError: true });
    if (form.password.length < 8) return setMsg({ text: 'Password must be at least 8 characters', isError: true });
    setLoading(true);
    const result = await register(form);
    setLoading(false);
    if (result.success) {
      setMsg({ text: '✓ Account created! Redirecting to login...', isError: false });
      setTimeout(() => navigate('/login'), 1500);
    } else {
      setMsg({ text: result.message, isError: true });
    }
  };

  return (
    <div className="auth-bg min-h-screen flex items-center justify-center px-4 py-10">
      {/* Ambient blobs */}
      <div
        className="pointer-events-none fixed top-1/3 right-1/4 w-96 h-96 rounded-full opacity-8 blur-3xl"
        style={{ background: 'radial-gradient(circle, #00D4AA 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none fixed bottom-1/3 left-1/4 w-80 h-80 rounded-full opacity-6 blur-3xl"
        style={{ background: 'radial-gradient(circle, #F4A261 0%, transparent 70%)' }}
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
          <h1 className="text-3xl font-bold text-text">Create account</h1>
          <p className="text-textLight mt-1 text-sm">Start tracking your voice health today</p>
        </div>

        <div className="glass-card p-8">
          {msg.text && (
            <div
              className="flex items-center gap-2 p-3 rounded-xl mb-5 text-sm"
              style={{
                background: msg.isError ? 'rgba(255, 107, 107, 0.1)' : 'rgba(0, 212, 170, 0.1)',
                border: `1px solid ${msg.isError ? 'rgba(255, 107, 107, 0.3)' : 'rgba(0, 212, 170, 0.3)'}`,
                color: msg.isError ? '#FF6B6B' : '#00D4AA',
              }}
            >
              <span>{msg.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-semibold text-textLight uppercase tracking-wider mb-2">Full Name</label>
                <input
                  type="text" placeholder="Jane Doe"
                  className="input-dark"
                  onChange={e => setForm({ ...form, full_name: e.target.value })} required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-textLight uppercase tracking-wider mb-2">Email</label>
                <input
                  type="email" placeholder="you@example.com"
                  className="input-dark"
                  onChange={e => setForm({ ...form, email: e.target.value })} required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-textLight uppercase tracking-wider mb-2">Password</label>
                <input
                  type="password" placeholder="Min. 8 characters"
                  className="input-dark"
                  onChange={e => setForm({ ...form, password: e.target.value })} required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-textLight uppercase tracking-wider mb-2">Date of Birth</label>
                  <input
                    type="date"
                    className="input-dark"
                    style={{ colorScheme: 'dark' }}
                    onChange={e => setForm({ ...form, date_of_birth: e.target.value })} required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-textLight uppercase tracking-wider mb-2">Gender</label>
                  <select
                    className="input-dark"
                    onChange={e => setForm({ ...form, gender: e.target.value })}
                    defaultValue=""
                    style={{ colorScheme: 'dark' }}
                  >
                    <option value="" disabled>Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-textLight uppercase tracking-wider mb-3">
                  Conditions to Monitor
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {CONDITIONS.map(({ label, icon }) => {
                    const selected = form.conditions.includes(label);
                    return (
                      <button
                        key={label} type="button" onClick={() => toggle(label)}
                        className="flex items-center gap-2 p-2.5 text-xs rounded-xl border transition-all duration-200 text-left"
                        style={{
                          background: selected ? 'rgba(0, 212, 170, 0.12)' : 'rgba(0, 0, 0, 0.2)',
                          borderColor: selected ? 'rgba(0, 212, 170, 0.5)' : 'rgba(30, 45, 69, 0.8)',
                          color: selected ? '#00D4AA' : '#8A9AB5',
                          boxShadow: selected ? '0 0 12px rgba(0, 212, 170, 0.15)' : 'none',
                        }}
                      >
                        <span>{icon}</span>
                        <span className="font-medium leading-tight">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        </div>

        <p className="text-center mt-5 text-sm text-textLight">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold" style={{ color: '#00D4AA' }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
