import React, { useState, useEffect, CSSProperties } from 'react';
import { VAULT_CATEGORIES } from '../types';
import { encrypt, generateStrongPassword, scorePassword } from '../crypto/cryptoService';
import { createVaultItem } from '../api/vault';
import { useAuthStore } from '../store/authStore';
import { useVaultStore } from '../store/vaultStore';
import { DecryptedVaultItem } from '../types';

const colors = {
  bg: '#0f172a',
  surface: '#1e293b',
  surface2: '#334155',
  accent: '#6366f1',
  accentHover: '#4f46e5',
  text: '#f1f5f9',
  textMuted: '#94a3b8',
  border: '#334155',
  green: '#22c55e',
  yellow: '#f59e0b',
  red: '#ef4444',
};

const STRENGTH_LABELS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];
const STRENGTH_COLORS = [colors.red, colors.red, colors.yellow, colors.green, colors.green];

interface AddPasswordModalProps {
  onClose: () => void;
}

export default function AddPasswordModal({ onClose }: AddPasswordModalProps) {
  const encryptionKey = useAuthStore((s) => s.encryptionKey);
  const addItem = useVaultStore((s) => s.addItem);

  const [title, setTitle] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<string>(VAULT_CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = scorePassword(password);

  // Close on Escape key
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  function handleGenerate() {
    setPassword(generateStrongPassword(20));
    setShowPassword(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!encryptionKey) {
      setError('Encryption key not available. Please re-login.');
      return;
    }
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    setSaving(true);
    try {
      const { encryptedData, iv } = await encrypt(encryptionKey, {
        username,
        password,
        url: url || undefined,
        notes: notes || undefined,
      });

      const created = await createVaultItem({
        title: title.trim(),
        encryptedData,
        iv,
        category,
      });

      const decrypted: DecryptedVaultItem = {
        ...created,
        username,
        password,
        url: url || undefined,
        notes: notes || undefined,
      };

      addItem(decrypted);
      onClose();
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    backgroundColor: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: '8px',
    padding: '10px 13px',
    color: colors.text,
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle: CSSProperties = {
    display: 'block',
    color: colors.textMuted,
    fontSize: '12px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '6px',
  };

  const fieldStyle: CSSProperties = {
    marginBottom: '16px',
  };

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 100,
        }}
      />

      {/* Modal */}
      <div
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 101,
          backgroundColor: colors.surface,
          borderRadius: '16px',
          border: `1px solid ${colors.border}`,
          boxShadow: '0 25px 60px -10px rgba(0,0,0,0.7)',
          width: '100%',
          maxWidth: '480px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '28px',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ color: colors.text, fontSize: '18px', fontWeight: 700, margin: 0 }}>
            Add new password
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: colors.textMuted,
              cursor: 'pointer',
              fontSize: '18px',
              padding: '4px 8px',
            }}
          >
            ✕
          </button>
        </div>

        {error && (
          <div style={{
            backgroundColor: 'rgba(239,68,68,0.12)',
            border: `1px solid rgba(239,68,68,0.3)`,
            borderRadius: '7px',
            padding: '10px 12px',
            color: colors.red,
            fontSize: '13px',
            marginBottom: '16px',
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSave} noValidate>
          {/* Title */}
          <div style={fieldStyle}>
            <label style={labelStyle}>Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={inputStyle}
              placeholder="e.g. GitHub, Netflix, Gmail"
              autoFocus
            />
          </div>

          {/* Username */}
          <div style={fieldStyle}>
            <label style={labelStyle}>Username / Email</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={inputStyle}
              placeholder="your@email.com"
            />
          </div>

          {/* Password */}
          <div style={fieldStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label style={{ ...labelStyle, marginBottom: 0 }}>Password *</label>
              <button
                type="button"
                onClick={handleGenerate}
                style={{
                  background: 'rgba(99,102,241,0.12)',
                  border: `1px solid rgba(99,102,241,0.3)`,
                  borderRadius: '6px',
                  padding: '3px 10px',
                  color: colors.accent,
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Generate
              </button>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ ...inputStyle, paddingRight: '70px', fontFamily: showPassword ? 'monospace' : 'inherit' }}
                placeholder="Enter or generate a password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: colors.textMuted,
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 500,
                }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {password.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: '3px',
                        borderRadius: '2px',
                        backgroundColor: i <= strength ? STRENGTH_COLORS[strength] : colors.surface2,
                      }}
                    />
                  ))}
                </div>
                <span style={{ color: STRENGTH_COLORS[strength], fontSize: '12px' }}>
                  {STRENGTH_LABELS[strength]}
                </span>
              </div>
            )}
          </div>

          {/* URL */}
          <div style={fieldStyle}>
            <label style={labelStyle}>Website URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              style={inputStyle}
              placeholder="https://example.com"
            />
          </div>

          {/* Category */}
          <div style={fieldStyle}>
            <label style={labelStyle}>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={inputStyle}
            >
              {VAULT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div style={fieldStyle}>
            <label style={labelStyle}>Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              style={{ ...inputStyle, resize: 'vertical', lineHeight: '1.5' }}
              placeholder="Optional notes…"
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1,
                padding: '11px',
                backgroundColor: saving ? colors.surface2 : colors.accent,
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
              }}
              onMouseEnter={(e) => {
                if (!saving) (e.currentTarget as HTMLButtonElement).style.backgroundColor = colors.accentHover;
              }}
              onMouseLeave={(e) => {
                if (!saving) (e.currentTarget as HTMLButtonElement).style.backgroundColor = colors.accent;
              }}
            >
              {saving ? 'Saving…' : 'Save password'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                flex: 1,
                padding: '11px',
                backgroundColor: 'transparent',
                color: colors.textMuted,
                border: `1px solid ${colors.border}`,
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
