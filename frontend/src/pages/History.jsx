import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="px-3 py-2 rounded-xl text-xs"
      style={{
        background: 'rgba(17, 24, 39, 0.95)',
        border: '1px solid rgba(30, 45, 69, 0.8)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <p className="text-textLight mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(4) : p.value}</strong>
        </p>
      ))}
    </div>
  );
}

export default function History() {
  const [chartData, setChartData] = useState([]);
  const [scoreData, setScoreData] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [activeTab, setActiveTab] = useState('score');

  useEffect(() => {
    axios.get(`${API}/recordings`)
      .then(res => setRecordings(res.data))
      .catch(() => setError('Failed to load recordings.'));

    axios.get(`${API}/analytics/trends?days=30`)
      .then(res => {
        const dates = res.data.dates;
        setChartData(dates.map((d, i) => ({
          date: d,
          jitter: res.data.jitter[i],
          shimmer: res.data.shimmer[i],
          rate: res.data.speech_rate[i],
        })));
        setScoreData(dates.map((d, i) => ({
          date: d,
          score: res.data.overall_score[i],
        })));
      })
      .catch(() => {});
  }, []);

  const exportPDF = async () => {
    setExporting(true);
    try {
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ]);
      const el = document.getElementById('history-content');
      const canvas = await html2canvas(el, { scale: 1.5 });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`airyx-history-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch {
      alert('PDF export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const tabs = [
    { id: 'score', label: 'Health Score' },
    { id: 'biomarkers', label: 'Biomarkers' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-text">Progress Tracking</h2>
          <p className="text-textLight text-sm mt-0.5">Your 30-day voice health history</p>
        </div>
        <button
          onClick={exportPDF}
          disabled={exporting}
          className="btn-ghost flex items-center gap-2 text-sm"
        >
          {exporting ? (
            <>
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Generating...
            </>
          ) : (
            <>
              <span>📄</span>
              Export PDF
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          className="p-3 rounded-xl text-sm"
          style={{
            background: 'rgba(255, 107, 107, 0.1)',
            border: '1px solid rgba(255, 107, 107, 0.2)',
            color: '#FF6B6B',
          }}
        >
          ⚠ {error}
        </div>
      )}

      <div id="history-content" className="space-y-6">
        {/* Chart card with tabs */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-text text-sm uppercase tracking-wider">Trends — Last 30 Days</h3>
            <div
              className="flex rounded-xl p-1 gap-1"
              style={{ background: 'rgba(0, 0, 0, 0.3)', border: '1px solid rgba(30, 45, 69, 0.8)' }}
            >
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
                  style={{
                    background: activeTab === tab.id ? 'rgba(0, 212, 170, 0.15)' : 'transparent',
                    color: activeTab === tab.id ? '#00D4AA' : '#8A9AB5',
                    border: activeTab === tab.id ? '1px solid rgba(0, 212, 170, 0.3)' : '1px solid transparent',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {(activeTab === 'score' ? scoreData : chartData).length === 0 ? (
            <div className="flex items-center justify-center py-16">
              <p className="text-textLight text-sm">No trend data available yet.</p>
            </div>
          ) : activeTab === 'score' ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={scoreData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGradH" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00D4AA" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#00D4AA" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8A9AB5' }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A9AB5' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="score" stroke="#00D4AA" strokeWidth={2.5} fill="url(#scoreGradH)"
                    dot={{ r: 3, fill: '#00D4AA', strokeWidth: 0 }} name="Score" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8A9AB5' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#8A9AB5' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ fontSize: 11, color: '#8A9AB5', paddingTop: 8 }}
                  />
                  <Line type="monotone" dataKey="jitter" stroke="#FF6B6B" strokeWidth={2} dot={false} name="Jitter" />
                  <Line type="monotone" dataKey="shimmer" stroke="#F4D03F" strokeWidth={2} dot={false} name="Shimmer" />
                  <Line type="monotone" dataKey="rate" stroke="#00D4AA" strokeWidth={2} dot={false} name="Speech Rate" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recordings table */}
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4 border-b" style={{ borderColor: 'rgba(30, 45, 69, 0.8)' }}>
            <h3 className="font-semibold text-text text-sm uppercase tracking-wider">Recording History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(30, 45, 69, 0.8)' }}>
                  {['Date', 'Score', 'Jitter', 'Shimmer', 'HNR', 'Status'].map(h => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                      style={{ color: '#4A5568' }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recordings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-textLight text-sm">
                      No recordings yet. Start your first voice check-in!
                    </td>
                  </tr>
                ) : (
                  recordings.map((r, idx) => {
                    const sc = r.overall_score;
                    const [badgeClass, badgeLabel] =
                      sc >= 80 ? ['badge-stable', 'Stable']
                      : sc >= 60 ? ['badge-caution', 'Caution']
                      : ['badge-alert', 'Alert'];
                    return (
                      <tr
                        key={r.id}
                        className="table-row-hover transition-colors duration-150"
                        style={{
                          borderBottom: idx < recordings.length - 1
                            ? '1px solid rgba(30, 45, 69, 0.5)'
                            : 'none',
                        }}
                      >
                        <td className="px-5 py-3.5 text-textLight">
                          {new Date(r.created_at).toLocaleDateString('en-US', {
                            month: 'short', day: 'numeric', year: 'numeric',
                          })}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className="font-bold text-base"
                            style={{
                              color: sc >= 80 ? '#00D4AA' : sc >= 60 ? '#F4D03F' : '#FF6B6B',
                            }}
                          >
                            {Math.round(sc)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-textLight font-mono text-xs">
                          {r.metrics?.jitter ?? '—'}
                        </td>
                        <td className="px-5 py-3.5 text-textLight font-mono text-xs">
                          {r.metrics?.shimmer ?? '—'}
                        </td>
                        <td className="px-5 py-3.5 text-textLight font-mono text-xs">
                          {r.metrics?.hnr ?? '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={badgeClass}>{badgeLabel}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
