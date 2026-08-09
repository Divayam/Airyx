import React, { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!user) return null;

  const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/history', label: 'History' },
  ];

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled
          ? 'rgba(10, 15, 30, 0.92)'
          : 'rgba(10, 15, 30, 0.7)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(30, 45, 69, 0.8)',
        boxShadow: scrolled ? '0 4px 24px rgba(0,0,0,0.4)' : 'none',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-2.5 group">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-bg font-bold text-sm transition-all duration-300 group-hover:scale-110"
            style={{
              background: 'linear-gradient(135deg, #00D4AA 0%, #0096FF 100%)',
              boxShadow: '0 2px 12px rgba(0, 212, 170, 0.4)',
            }}
          >
            A
          </div>
          <span className="font-bold text-lg tracking-tight text-text">
            AIR<span className="glow-text">YX</span>
          </span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {links.map(({ to, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className="relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
                style={{
                  color: active ? '#00D4AA' : '#8A9AB5',
                  background: active ? 'rgba(0, 212, 170, 0.08)' : 'transparent',
                }}
              >
                {label}
                {active && (
                  <span
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                    style={{ background: '#00D4AA', boxShadow: '0 0 6px #00D4AA' }}
                  />
                )}
              </Link>
            );
          })}

          <div
            className="w-px h-5 mx-2"
            style={{ background: 'rgba(30, 45, 69, 0.8)' }}
          />

          {/* User chip */}
          <div className="flex items-center gap-2 mr-2">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
              style={{
                background: 'linear-gradient(135deg, rgba(0, 212, 170, 0.2) 0%, rgba(0, 150, 255, 0.2) 100%)',
                border: '1px solid rgba(0, 212, 170, 0.3)',
                color: '#00D4AA',
              }}
            >
              {user?.full_name?.[0]?.toUpperCase() || 'U'}
            </div>
            <span className="text-sm text-textLight hidden sm:block">
              {user?.full_name?.split(' ')[0]}
            </span>
          </div>

          <button
            onClick={logout}
            className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:bg-alert/10"
            style={{ color: '#FF6B6B' }}
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
