import React, { useState, CSSProperties } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login } from '../api/auth';
import { deriveKey, deriveSaltFromEmail } from '../crypto/cryptoService';
import { useAuthStore } from '../store/authStore';

const colors = {
  bg: '#0f172a',
  surface: '#1e293b',
  surface2: '#334155',
  accent: '#6366f1',
  accentHover: '#4f46e5',
  text: '#f1f5f9',
  textMuted: '#94a3b8',
  border: '#334155',
  red: '#ef4444',
};

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: colors.bg,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    padding: '24px',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: '16px',
    padding: '48px 40px',
    width: '100%',
    maxWidth: '420px',
    border: `1px solid ${colors.border}`,
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.6)',
  },
  logoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '8px',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: '28px',
    fontWeight: 800,
    color: colors.text,
    letterSpacing: '-0.5px',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: '14px',
    textAlign: 'center',
    marginBottom: '36px',
  },
  label: {
    display: 'block',
    color: colors.textMuted,
    fontSize: '13px',
    fontWeight: 500,
    marginBottom: '6px',
    letterSpacing: '0.3px',
  },
  input: {
    width: '100%',
    backgroundColor: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: '8px',
    padding: '11px 14px',
    color: colors.text,
    fontSize: '15px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s',
  },
  fieldGroup: {
    marginBottom: '20px',
  },
  button: {
    width: '100%',
    padding: '13px',
    backgroundColor: colors.accent,
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background-color 0.15s, opacity 0.15s',
    marginTop: '8px',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    border: `1px solid rgba(239, 68, 68, 0.3)`,
    borderRadius: '8px',
    padding: '12px 14px',
    color: colors.red,
    fontSize: '13px',
    marginBottom: '20px',
  },
  linkRow: {
    marginTop: '24px',
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: '14px',
  },
  link: {
    color: colors.accent,
    textDecoration: 'none',
    fontWeight: 600,
  },
};

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailFocused, setEmailFocused] = useState(false);
  const [pwFocused, setPwFocused] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please enter your email and master password.');
      return;
    }

    setLoading(true);
    try {
      const data = await login(email, password);

      // Derive the AES-256-GCM key in-browser — never sent to server
      const salt = await deriveSaltFromEmail(email);
      const encryptionKey = await deriveKey(password, salt);

      setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        email: data.email,
        userId: data.userId,
        encryptionKey,
      });

      navigate('/vault');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Invalid email or password.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Logo */}
        <div style={styles.logoRow}>
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="10" fill="#6366f1" />
            <path
              d="M18 8C14.686 8 12 10.686 12 14v2H10a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V18a2 2 0 00-2-2h-2v-2c0-3.314-2.686-6-6-6zm0 2c2.21 0 4 1.79 4 4v2h-8v-2c0-2.21 1.79-4 4-4zm0 10a2 2 0 110 4 2 2 0 010-4z"
              fill="white"
            />
          </svg>
          <span style={styles.logoText}>Lockr</span>
        </div>

        <p style={styles.subtitle}>Sign in to your password vault</p>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="email">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              placeholder="you@example.com"
              style={{
                ...styles.input,
                borderColor: emailFocused ? colors.accent : colors.border,
                boxShadow: emailFocused
                  ? `0 0 0 3px rgba(99,102,241,0.2)`
                  : 'none',
              }}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="password">
              Master password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setPwFocused(true)}
              onBlur={() => setPwFocused(false)}
              placeholder="••••••••••••"
              style={{
                ...styles.input,
                borderColor: pwFocused ? colors.accent : colors.border,
                boxShadow: pwFocused
                  ? `0 0 0 3px rgba(99,102,241,0.2)`
                  : 'none',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.button,
              backgroundColor: loading ? colors.surface2 : colors.accent,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading)
                (e.currentTarget as HTMLButtonElement).style.backgroundColor =
                  colors.accentHover;
            }}
            onMouseLeave={(e) => {
              if (!loading)
                (e.currentTarget as HTMLButtonElement).style.backgroundColor =
                  colors.accent;
            }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div style={styles.linkRow}>
          Don't have an account?{' '}
          <Link to="/register" style={styles.link}>
            Create one
          </Link>
        </div>
      </div>
    </div>
  );
}
