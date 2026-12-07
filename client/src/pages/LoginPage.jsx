import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function LoginPage() {
  const { user, token, login, register, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const destination = location.state?.from?.pathname || '/books';

  useEffect(() => {
    if (token && user) {
      navigate(destination, { replace: true });
    }
  }, [token, user, navigate, destination]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfo('');
    clearSessionMessage();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    clearSessionMessage();
    setSubmitting(true);

    try {
      if (mode === 'register') {
        await register(email, password);
        setMode('login');
        setPassword('');
        setInfo('Account created! Please sign in with your credentials.');
      } else {
        await login(email, password);
        navigate(destination, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '420px', margin: '60px auto', padding: '24px', border: '1px solid #cbd5e1', borderRadius: '8px', backgroundColor: '#ffffff', fontFamily: 'Segoe UI, sans-serif' }}>
      <h1 style={{ margin: '0 0 16px 0', fontSize: '22px' }}>
        {mode === 'login' ? 'Sign In to Reading List' : 'Create an Account'}
      </h1>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={() => switchMode('login')}
          disabled={submitting}
          style={{
            flex: 1,
            padding: '8px',
            borderRadius: '4px',
            border: '1px solid #cbd5e1',
            backgroundColor: mode === 'login' ? '#2563eb' : '#f1f5f9',
            color: mode === 'login' ? '#fff' : '#334155',
            cursor: 'pointer'
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => switchMode('register')}
          disabled={submitting}
          style={{
            flex: 1,
            padding: '8px',
            borderRadius: '4px',
            border: '1px solid #cbd5e1',
            backgroundColor: mode === 'register' ? '#2563eb' : '#f1f5f9',
            color: mode === 'register' ? '#fff' : '#334155',
            cursor: 'pointer'
          }}
        >
          Register
        </button>
      </div>

      {sessionMessage && (
        <div style={{ padding: '10px', backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #f59e0b', borderRadius: '6px', marginBottom: '14px', fontSize: '14px' }}>
          {sessionMessage}
        </div>
      )}

      {info && (
        <div style={{ padding: '10px', backgroundColor: '#dcfce7', color: '#166534', border: '1px solid #4ade80', borderRadius: '6px', marginBottom: '14px', fontSize: '14px' }}>
          {info}
        </div>
      )}

      {error && (
        <div style={{ padding: '10px', backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #f87171', borderRadius: '6px', marginBottom: '14px', fontSize: '14px' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '14px' }}>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '14px' }}>
          Password {mode === 'register' && <span style={{ color: '#64748b', fontSize: '12px' }}>(8–72 bytes)</span>}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          style={{ padding: '10px', backgroundColor: '#0f766e', color: '#fff', border: 'none', borderRadius: '4px', cursor: submitting ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
        >
          {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Register'}
        </button>
      </form>
    </div>
  );
}
