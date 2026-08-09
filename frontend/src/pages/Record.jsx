import React, { useState, useRef, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const METRIC_INFO = {
  jitter: { label: 'Jitter', desc: 'Frequency variation', icon: '〜' },
  shimmer: { label: 'Shimmer', desc: 'Amplitude variation', icon: '◈' },
  hnr: { label: 'HNR', desc: 'Harmonics-to-noise', icon: '≋' },
  speech_rate: { label: 'Speech Rate', desc: 'Syllables/sec', icon: '▶' },
  breathiness: { label: 'Breathiness', desc: 'Aspiration level', icon: '∿' },
  pause_ratio: { label: 'Pause Ratio', desc: 'Silent frames', icon: '⏸' },
};

export default function Record() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [status, setStatus] = useState('idle'); // idle | recording | processing | done
  const [timeLeft, setTimeLeft] = useState(15);
  const [result, setResult] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [ripple, setRipple] = useState(false);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const canvasRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);

  // Pulse ripple during recording
  useEffect(() => {
    if (status === 'recording') {
      setRipple(true);
    } else {
      setRipple(false);
    }
  }, [status]);

  const startRecording = async () => {
    setUploadError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = e => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        setStatus('processing');
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' });
        const fd = new FormData();
        fd.append('file', blob, 'sample.wav');
        try {
          const res = await axios.post(`${API}/recordings/upload`, fd);
          setResult(res.data);
          setStatus('done');
        } catch (e) {
          const msg = e.response?.data?.detail || 'Upload failed. Please try again.';
          setUploadError(msg);
          setStatus('idle');
        }
        stream.getTracks().forEach(t => t.stop());
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      };

      recorder.start();
      setStatus('recording');

      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 512;
      source.connect(analyserRef.current);
      drawWaveform();

      let sec = 15;
      setTimeLeft(sec);
      const t = setInterval(() => {
        sec--;
        setTimeLeft(sec);
        if (sec <= 0) { clearInterval(t); recorder.stop(); }
      }, 1000);
    } catch {
      setUploadError('Microphone access denied. Please allow microphone access and try again.');
    }
  };

  const drawWaveform = () => {
    if (!analyserRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      analyserRef.current.getByteTimeDomainData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Glow waveform
      ctx.shadowColor = '#00D4AA';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#00D4AA';
      ctx.beginPath();

      const sliceWidth = canvas.width / bufferLength;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();

      // Dim reflected waveform
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.15;
      ctx.strokeStyle = '#00D4AA';
      ctx.lineWidth = 1;
      ctx.beginPath();
      x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = canvas.height - (v * canvas.height) / 2;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    draw();
  };

  const reset = () => {
    setStatus('idle');
    setResult(null);
    setTimeLeft(15);
    setUploadError('');
  };

  const score = result?.overall_score;
  const scoreColor = score >= 80 ? '#00D4AA' : score >= 60 ? '#F4D03F' : '#FF6B6B';

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      {/* Page header */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-text">Daily Voice Check-in</h2>
        <p className="text-textLight text-sm mt-1">
          Speak naturally for 15 seconds — say anything that comes to mind
        </p>
      </div>

      <div className="glass-card p-8">
        {/* Waveform area */}
        <div
          className="relative rounded-xl overflow-hidden mb-6"
          style={{
            background: 'rgba(0, 0, 0, 0.3)',
            border: `1px solid ${status === 'recording' ? 'rgba(0, 212, 170, 0.4)' : 'rgba(30, 45, 69, 0.8)'}`,
            boxShadow: status === 'recording' ? '0 0 20px rgba(0, 212, 170, 0.15)' : 'none',
            transition: 'all 0.4s ease',
          }}
        >
          <canvas
            ref={canvasRef}
            width="600"
            height="100"
            className="w-full"
            style={{ display: 'block' }}
          />
          {status === 'idle' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex items-end gap-1 opacity-20">
                {Array.from({ length: 32 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-full"
                    style={{
                      width: 3,
                      height: 4 + Math.sin(i * 0.5) * 16 + Math.random() * 8,
                      background: '#00D4AA',
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Timer / status */}
        <div className="flex flex-col items-center gap-2 mb-6">
          {status === 'recording' && (
            <div className="flex items-center gap-2 mb-1">
              <div
                className="w-2 h-2 rounded-full"
                style={{
                  background: '#FF6B6B',
                  boxShadow: '0 0 8px #FF6B6B',
                  animation: 'pulse 1s ease-in-out infinite',
                }}
              />
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#FF6B6B' }}>
                Recording
              </span>
            </div>
          )}

          <div
            className="text-6xl font-bold tabular-nums tracking-tight"
            style={{
              color: status === 'recording'
                ? (timeLeft <= 5 ? '#F4D03F' : '#00D4AA')
                : status === 'done'
                ? '#00D4AA'
                : '#4A5568',
              textShadow: status === 'recording' ? '0 0 30px rgba(0, 212, 170, 0.4)' : 'none',
              transition: 'color 0.3s ease',
            }}
          >
            {status === 'recording'
              ? `00:${String(timeLeft).padStart(2, '0')}`
              : status === 'processing'
              ? '...'
              : status === 'done'
              ? '✓'
              : '00:15'}
          </div>

          {status === 'recording' && (
            <div className="w-48 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${((15 - timeLeft) / 15) * 100}%`,
                  background: timeLeft <= 5
                    ? 'linear-gradient(90deg, #F4D03F, #FF6B6B)'
                    : 'linear-gradient(90deg, #00D4AA, #0096FF)',
                }}
              />
            </div>
          )}

          {status === 'processing' && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-textLight text-sm">Analyzing vocal biomarkers</p>
              <div className="loading-dots">
                <span /><span /><span />
              </div>
            </div>
          )}
        </div>

        {/* Error */}
        {uploadError && (
          <div
            className="flex items-center gap-2 p-3 rounded-xl mb-4 text-sm"
            style={{
              background: 'rgba(255, 107, 107, 0.1)',
              border: '1px solid rgba(255, 107, 107, 0.3)',
              color: '#FF6B6B',
            }}
          >
            <span>⚠</span>
            <span>{uploadError}</span>
          </div>
        )}

        {/* CTA */}
        {status === 'idle' && (
          <div className="flex justify-center">
            <button
              onClick={startRecording}
              className="relative group flex items-center gap-3 px-10 py-4 rounded-2xl font-bold text-lg text-bg transition-all duration-300"
              style={{
                background: 'linear-gradient(135deg, #00D4AA 0%, #0096FF 100%)',
                boxShadow: '0 4px 24px rgba(0, 212, 170, 0.4)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.boxShadow = '0 6px 32px rgba(0, 212, 170, 0.6)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.boxShadow = '0 4px 24px rgba(0, 212, 170, 0.4)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <span className="text-2xl">🎙️</span>
              Start 15s Recording
            </button>
          </div>
        )}

        {/* Results */}
        {status === 'done' && result && (
          <div className="space-y-5 animate-slide-up">
            {/* Score */}
            <div
              className="rounded-xl p-4 text-center"
              style={{
                background: `${scoreColor}0D`,
                border: `1px solid ${scoreColor}30`,
              }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: scoreColor }}>
                Health Score
              </p>
              <p className="text-5xl font-bold" style={{ color: scoreColor }}>
                {Math.round(score)}
                <span className="text-2xl text-textLight">/100</span>
              </p>
            </div>

            {/* Interpretation */}
            <div
              className="p-4 rounded-xl text-sm text-center leading-relaxed"
              style={{
                background: 'rgba(0, 212, 170, 0.06)',
                border: '1px solid rgba(0, 212, 170, 0.15)',
                color: '#00D4AA',
              }}
            >
              "{result.interpretation}"
            </div>

            {/* Metrics grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {Object.entries(result.metrics).map(([k, v]) => {
                const info = METRIC_INFO[k] || { label: k, desc: '', icon: '◦' };
                return (
                  <div
                    key={k}
                    className="flex flex-col gap-1 p-3 rounded-xl"
                    style={{
                      background: 'rgba(0, 0, 0, 0.3)',
                      border: '1px solid rgba(30, 45, 69, 0.8)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-textMuted text-xs uppercase tracking-wider">{info.label}</span>
                      <span className="text-textMuted text-sm">{info.icon}</span>
                    </div>
                    <span className="text-text font-bold text-lg">{v}</span>
                    <span className="text-textMuted text-xs">{info.desc}</span>
                  </div>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => navigate('/dashboard')}
                className="btn-primary flex-1"
              >
                Save & Continue
              </button>
              <button
                onClick={reset}
                className="btn-ghost flex-1"
              >
                Re-record
              </button>
            </div>
          </div>
        )}
      </div>

      {status === 'idle' && (
        <button
          onClick={() => navigate('/dashboard')}
          className="w-full mt-4 text-center text-textLight text-sm hover:text-text transition py-2"
        >
          ← Back to Dashboard
        </button>
      )}
    </div>
  );
}
