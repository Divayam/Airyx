import React, { useContext, useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Animated score ring
function ScoreRing({ score, size = 140 }) {
  const [displayed, setDisplayed] = useState(0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const progress = score != null ? Math.min(100, Math.max(0, score)) : 0;
  const offset = circumference - (progress / 100) * circumference;

  const color = score >= 80 ? '#00D4AA' : score >= 60 ? '#F4D03F' : '#FF6B6B';
  const glowColor = score >= 80
    ? 'rgba(0, 212, 170, 0.4)'
    : score >= 60
    ? 'rgba(244, 208, 63, 0.4)'
    : 'rgba(255, 107, 107, 0.4)';

  useEffect(() => {
    if (score == null) return;
    let start = 0;
    const target = Math.round(score);
    const step = Math.max(1, Math.ceil(target / 50));
    const interval = setInterval(() => {
      start += step;
      if (start >= target) { setDisplayed(target); clearInterval(interval); }
      else setDisplayed(start);
    }, 20);
    return () => clearInterval(interval);
  }, [score]);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 120 120" className="-rotate-90">
        {/* Track */}
        <circle
          cx="60" cy="60" r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="10"
        />
        {/* Progress */}
        <circle
          cx="60" cy="60" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={score != null ? offset : circumference}
          style={{
            transition: 'stroke-dashoffset 1.4s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.5s ease',
            filter: `drop-shadow(0 0 8px ${glowColor})`,
          }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-bold" style={{ color }}>
          {score != null ? displayed : '--'}
        </span>
        <span className="text-xs text-textLight font-medium">/100</span>
      </div>
    </div>
  );
}

// Custom chart tooltip
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 text-xs">
      <p className="text-textLight mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [latest, setLatest] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API}/recordings/latest`)
      .then(res => setLatest(res.data))
      .catch(() => setError('Failed to load latest recording.'));

    axios.get(`${API}/analytics/trends?days=30`)
      .then(res => {
        setChartData(res.data.dates.map((d, i) => ({
          date: d,
          score: res.data.overall_score[i],
          jitter: res.data.jitter[i],
          shimmer: res.data.shimmer[i],
        })));
      })
      .catch(() => {});

    axios.get(`${API}/alerts`)
      .then(res => setAlerts(res.data))
      .catch(() => {});
  }, []);

  const dismissAlert = (id) => {
    axios.put(`${API}/alerts/${id}/read`)
      .then(() => setAlerts(prev => prev.filter(a => a.id !== id)))
      .catch(() => {});
  };

  const score = latest?.overall_score;
  const scoreColor = score >= 80 ? '#00D4AA' : score >= 60 ? '#F4D03F' : '#FF6B6B';
  const scoreLabel = score >= 80 ? 'Stable' : score >= 60 ? 'Caution' : 'Alert';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Error */}
      {error && (
        <div
          className="flex items-center gap-2 p-3 rounded-xl text-sm"
          style={{
            background: 'rgba(255, 107, 107, 0.1)',
            border: '1px solid rgba(255, 107, 107, 0.2)',
            color: '#FF6B6B',
          }}
        >
          ⚠ {error}
        </div>
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map(a => (
            <div
              key={a.id}
              className="flex items-start justify-between p-4 rounded-xl text-sm"
              style={{
                background: 'rgba(255, 107, 107, 0.08)',
                border: '1px solid rgba(255, 107, 107, 0.25)',
                color: '#FF6B6B',
              }}
            >
              <div className="flex items-start gap-2">
                <span className="text-base">⚠️</span>
                <span>{a.message}</span>
              </div>
              <button
                onClick={() => dismissAlert(a.id)}
                className="ml-4 text-xs shrink-0 opacity-60 hover:opacity-100 transition"
                style={{ color: '#FF6B6B' }}
              >
                Dismiss ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-3xl font-bold text-text">
            Hello, {user?.full_name?.split(' ')[0]}{' '}
            <span className="animate-pulse-slow inline-block">👋</span>
          </h1>
          <p className="text-textLight mt-1 text-sm">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            {' · '}Ready for your daily check-in?
          </p>
        </div>
        <button
          onClick={() => navigate('/record')}
          className="btn-primary flex items-center gap-2 text-sm px-6 py-3"
        >
          <span className="text-lg">🎙️</span>
          Start Recording
        </button>
      </div>

      {/* Top cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Score card */}
        <div
          className="glass-card p-6 flex items-center gap-5"
          style={{
            borderColor: score != null ? (scoreColor + '40') : 'rgba(30,45,69,0.8)',
            boxShadow: score != null ? `0 4px 24px rgba(0,0,0,0.4), 0 0 20px ${scoreColor}15` : undefined,
          }}
        >
          <ScoreRing score={score} size={100} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-textLight uppercase tracking-wider mb-1">
              Latest Score
            </p>
            {score != null ? (
              <>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className="px-2 py-0.5 rounded-full text-xs font-semibold"
                    style={{
                      background: `${scoreColor}20`,
                      color: scoreColor,
                      border: `1px solid ${scoreColor}40`,
                    }}
                  >
                    {scoreLabel}
                  </span>
                </div>
                <p className="text-textLight text-xs mt-2 leading-relaxed line-clamp-2">
                  {latest.interpretation}
                </p>
              </>
            ) : (
              <p className="text-textLight text-sm mt-1">No recording yet today</p>
            )}
          </div>
        </div>

        {/* Conditions card */}
        <div className="glass-card p-6">
          <p className="text-xs font-semibold text-textLight uppercase tracking-wider mb-3">
            Monitoring
          </p>
          {user?.conditions?.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {user.conditions.map(c => (
                <span
                  key={c}
                  className="px-3 py-1 rounded-full text-xs font-medium"
                  style={{
                    background: 'rgba(0, 212, 170, 0.1)',
                    color: '#00D4AA',
                    border: '1px solid rgba(0, 212, 170, 0.25)',
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-textLight text-sm">No conditions configured</p>
          )}
        </div>

        {/* Quick stats card */}
        <div className="glass-card p-6">
          <p className="text-xs font-semibold text-textLight uppercase tracking-wider mb-3">
            Latest Biomarkers
          </p>
          {latest?.metrics ? (
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'jitter', label: 'Jitter' },
                { key: 'shimmer', label: 'Shimmer' },
                { key: 'hnr', label: 'HNR' },
                { key: 'speech_rate', label: 'Speech Rate' },
              ].map(({ key, label }) => (
                <div key={key} className="metric-pill">
                  <span className="text-xs text-textLight">{label}</span>
                  <span className="text-sm font-semibold text-text">
                    {latest.metrics[key] ?? '--'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-textLight text-sm">Record your voice to see metrics</p>
          )}
        </div>
      </div>

      {/* Trend chart */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-semibold text-text">30-Day Progression</h3>
            <p className="text-xs text-textLight mt-0.5">Health score over time</p>
          </div>
          {chartData.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: '#00D4AA', boxShadow: '0 0 6px #00D4AA' }} />
              <span className="text-xs text-textLight">Health Score</span>
            </div>
          )}
        </div>

        {chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
              style={{ background: 'rgba(0, 212, 170, 0.08)', border: '1px solid rgba(0, 212, 170, 0.15)' }}
            >
              📈
            </div>
            <p className="text-textLight text-sm">Complete your first recording to see trends</p>
            <button onClick={() => navigate('/record')} className="btn-primary text-sm px-4 py-2">
              Record now
            </button>
          </div>
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00D4AA" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#00D4AA" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#8A9AB5' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#8A9AB5' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#00D4AA"
                  strokeWidth={2.5}
                  fill="url(#scoreGrad)"
                  dot={{ r: 3, fill: '#00D4AA', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#00D4AA', boxShadow: '0 0 10px #00D4AA' }}
                  name="Health Score"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
