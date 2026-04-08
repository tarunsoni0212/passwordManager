import React, { useState, CSSProperties } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register, login } from '../api/auth';
import { deriveKey, deriveSaltFromEmail, scorePassword } from '../crypto/cryptoService';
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
  yellow: '#f59e0b',
  green: '#22c55e',
};

const STRENGTH_LABELS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];
const STRENGTH_COLORS = [
  colors.red,
  colors.red,
  colors.yellow,
  colors.green,
  colors.green,
];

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
    maxWidth: '440px',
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
    marginBottom: '28px',
  },
  label: {
    display: 'block',
    color: colors.textMuted,
    fontSize: '13px',
    fontWeight: 500,
    marginBottom: '6px',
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
  },
  fieldGroup: {
    marginBottom: '18px',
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
  warningBox: {
    backgroundColor: 'rgba(245,158,11,0.1)',
    border: `1px solid rgba(245,158,11,0.3)`,
    borderRadius: '8px',
    padding: '12px 14px',
    color: colors.yellow,
    fontSize: '13px',
    marginBottom: '20px',
    display: 'flex',
    gap: '8px',
    alignItems: 'flex-start',
  },
  strengthBar: {
    display: 'flex',
    gap: '4px',
    marginTop: '8px',
  },
  strengthLabel: {
    fontSize: '12px',
    marginTop: '5px',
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

export default function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [focusedField, setFocusedField] = useState<string | null>(null);

  const strength = scorePassword(password);

  function getInputStyle(field: string): CSSProperties {
    return {
      ...styles.input,
      borderColor: focusedField === field ? colors.accent : colors.border,
      boxShadow:
        focusedField === field ? '0 0 0 3px rgba(99,102,241,0.2)' : 'none',
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email || !password || !confirmPassword) {
      setError('All fields are required.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Master password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      await register(email, password);

      // Auto-login after registration
      const data = await login(email, password);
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
          ?.message ?? 'Registration failed. Please try again.';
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

        <p style={styles.subtitle}>Create your secure password vault</p>

        {/* Security warning */}
        <div style={styles.warningBox}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: '1px' }}>
            <path
              d="M12 2L2 19h20L12 2zm0 3.5L19.5 17h-15L12 5.5zM11 10v4h2v-4h-2zm0 5v2h2v-2h-2z"
              fill={colors.yellow}
            />
          </svg>
          <span>
            Your master password <strong>cannot be recovered</strong>. If you
            forget it, all your data will be permanently lost. Store it in a
            safe place.
          </span>
        </div>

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
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              placeholder="you@example.com"
              style={getInputStyle('email')}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="password">
              Master password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField(null)}
              placeholder="••••••••••••"
              style={getInputStyle('password')}
            />
            {password.length > 0 && (
              <>
                <div style={styles.strengthBar}>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: '4px',
                        borderRadius: '2px',
                        backgroundColor:
                          i <= strength
                            ? STRENGTH_COLORS[strength]
                            : colors.surface2,
                        transition: 'background-color 0.2s',
                      }}
                    />
                  ))}
                </div>
                <span
                  style={{
                    ...styles.strengthLabel,
                    color: STRENGTH_COLORS[strength],
                  }}
                >
                  {STRENGTH_LABELS[strength]}
                </span>
              </>
            )}
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="confirmPassword">
              Confirm master password
            </label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              onFocus={() => setFocusedField('confirm')}
              onBlur={() => setFocusedField(null)}
              placeholder="••••••••••••"
              style={{
                ...getInputStyle('confirm'),
                borderColor:
                  confirmPassword.length > 0 && confirmPassword !== password
                    ? colors.red
                    : focusedField === 'confirm'
                    ? colors.accent
                    : colors.border,
              }}
            />
            {confirmPassword.length > 0 && confirmPassword !== password && (
              <span style={{ color: colors.red, fontSize: '12px', marginTop: '5px', display: 'block' }}>
                Passwords do not match
              </span>
            )}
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
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <div style={styles.linkRow}>
          Already have an account?{' '}
          <Link to="/login" style={styles.link}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
