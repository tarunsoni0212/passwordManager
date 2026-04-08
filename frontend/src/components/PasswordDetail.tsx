import { useState, CSSProperties } from 'react';
import { DecryptedVaultItem, VAULT_CATEGORIES } from '../types';
import { encrypt, scorePassword } from '../crypto/cryptoService';
import { updateVaultItem, deleteVaultItem } from '../api/vault';
import { useAuthStore } from '../store/authStore';
import { useVaultStore } from '../store/vaultStore';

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

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard may be unavailable
    }
  }

  return (
    <button
      onClick={handleCopy}
      title="Copy to clipboard"
      style={{
        background: copied ? 'rgba(34,197,94,0.15)' : colors.surface2,
        border: `1px solid ${copied ? colors.green : colors.border}`,
        borderRadius: '6px',
        padding: '5px 10px',
        cursor: 'pointer',
        color: copied ? colors.green : colors.textMuted,
        fontSize: '12px',
        fontWeight: 500,
        transition: 'all 0.15s',
      }}
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

interface PasswordDetailProps {
  item: DecryptedVaultItem;
  onClose: () => void;
}

export default function PasswordDetail({ item, onClose }: PasswordDetailProps) {
  const encryptionKey = useAuthStore((s) => s.encryptionKey);
  const { updateItem, removeItem } = useVaultStore();

  const [editing, setEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Edit form state
  const [editTitle, setEditTitle] = useState(item.title);
  const [editUsername, setEditUsername] = useState(item.username);
  const [editPassword, setEditPassword] = useState(item.password);
  const [editUrl, setEditUrl] = useState(item.url ?? '');
  const [editCategory, setEditCategory] = useState(item.category);
  const [editNotes, setEditNotes] = useState(item.notes ?? '');
  const [showEditPassword, setShowEditPassword] = useState(false);

  const strength = scorePassword(editing ? editPassword : item.password);

  function startEdit() {
    setEditTitle(item.title);
    setEditUsername(item.username);
    setEditPassword(item.password);
    setEditUrl(item.url ?? '');
    setEditCategory(item.category);
    setEditNotes(item.notes ?? '');
    setShowEditPassword(false);
    setEditing(true);
    setError(null);
  }

  function cancelEdit() {
    setEditing(false);
    setError(null);
  }

  async function handleSave() {
    if (!encryptionKey) {
      setError('Encryption key not available. Please re-login.');
      return;
    }
    if (!editTitle.trim()) {
      setError('Title is required.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const { encryptedData, iv } = await encrypt(encryptionKey, {
        username: editUsername,
        password: editPassword,
        url: editUrl,
        notes: editNotes,
      });

      const updated = await updateVaultItem(item.id, {
        title: editTitle,
        encryptedData,
        iv,
        category: editCategory,
      });

      const decryptedUpdated: DecryptedVaultItem = {
        ...updated,
        username: editUsername,
        password: editPassword,
        url: editUrl || undefined,
        notes: editNotes || undefined,
      };

      updateItem(item.id, decryptedUpdated);
      setEditing(false);
    } catch {
      setError('Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await deleteVaultItem(item.id);
      removeItem(item.id);
      onClose();
    } catch {
      setError('Failed to delete item.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    backgroundColor: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: '7px',
    padding: '9px 12px',
    color: colors.text,
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const fieldLabelStyle: CSSProperties = {
    color: colors.textMuted,
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
    marginBottom: '6px',
  };

  const valueStyle: CSSProperties = {
    color: colors.text,
    fontSize: '14px',
    fontFamily: "'Inter', -apple-system, sans-serif",
    wordBreak: 'break-all',
  };

  return (
    <div
      style={{
        backgroundColor: colors.surface,
        borderLeft: `1px solid ${colors.border}`,
        height: '100%',
        overflowY: 'auto',
        padding: '28px 24px',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {editing ? (
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              style={{ ...inputStyle, fontSize: '18px', fontWeight: 700 }}
              placeholder="Title"
            />
          ) : (
            <h2 style={{ color: colors.text, fontSize: '18px', fontWeight: 700, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {item.title}
            </h2>
          )}
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: colors.textMuted,
            cursor: 'pointer',
            fontSize: '20px',
            padding: '4px 8px',
            marginLeft: '12px',
            flexShrink: 0,
          }}
          title="Close"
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

      {/* Category */}
      <div style={{ marginBottom: '20px' }}>
        <div style={fieldLabelStyle}>Category</div>
        {editing ? (
          <select
            value={editCategory}
            onChange={(e) => setEditCategory(e.target.value)}
            style={{ ...inputStyle }}
          >
            {VAULT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        ) : (
          <span style={valueStyle}>{item.category}</span>
        )}
      </div>

      {/* URL */}
      {(item.url || editing) && (
        <div style={{ marginBottom: '20px' }}>
          <div style={fieldLabelStyle}>Website URL</div>
          {editing ? (
            <input
              value={editUrl}
              onChange={(e) => setEditUrl(e.target.value)}
              style={inputStyle}
              placeholder="https://example.com"
            />
          ) : item.url ? (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: colors.accent, fontSize: '14px', wordBreak: 'break-all' }}
            >
              {item.url}
            </a>
          ) : null}
        </div>
      )}

      {/* Username */}
      <div style={{ marginBottom: '20px' }}>
        <div style={fieldLabelStyle}>Username</div>
        {editing ? (
          <input
            value={editUsername}
            onChange={(e) => setEditUsername(e.target.value)}
            style={inputStyle}
            placeholder="username or email"
          />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={valueStyle}>{item.username || '(none)'}</span>
            {item.username && <CopyButton value={item.username} />}
          </div>
        )}
      </div>

      {/* Password */}
      <div style={{ marginBottom: '20px' }}>
        <div style={fieldLabelStyle}>Password</div>
        {editing ? (
          <div style={{ position: 'relative' }}>
            <input
              type={showEditPassword ? 'text' : 'password'}
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
              style={{ ...inputStyle, paddingRight: '80px' }}
              placeholder="password"
            />
            <button
              type="button"
              onClick={() => setShowEditPassword(!showEditPassword)}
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
              {showEditPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                ...valueStyle,
                fontFamily: showPassword ? 'monospace' : 'inherit',
                letterSpacing: showPassword ? '0.05em' : 'normal',
              }}
            >
              {showPassword ? item.password : '••••••••••••'}
            </span>
            <button
              onClick={() => setShowPassword(!showPassword)}
              style={{
                background: 'none',
                border: `1px solid ${colors.border}`,
                borderRadius: '6px',
                padding: '4px 9px',
                cursor: 'pointer',
                color: colors.textMuted,
                fontSize: '12px',
              }}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
            <CopyButton value={item.password} />
          </div>
        )}

        {/* Strength meter */}
        <div style={{ marginTop: '10px' }}>
          <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: '3px',
                  borderRadius: '2px',
                  backgroundColor:
                    i <= strength
                      ? STRENGTH_COLORS[strength]
                      : colors.surface2,
                }}
              />
            ))}
          </div>
          <span style={{ color: STRENGTH_COLORS[strength], fontSize: '12px' }}>
            {STRENGTH_LABELS[strength]}
          </span>
        </div>
      </div>

      {/* Notes */}
      {(item.notes || editing) && (
        <div style={{ marginBottom: '20px' }}>
          <div style={fieldLabelStyle}>Notes</div>
          {editing ? (
            <textarea
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={4}
              style={{
                ...inputStyle,
                resize: 'vertical',
                lineHeight: '1.5',
              }}
              placeholder="Optional notes…"
            />
          ) : (
            <p style={{ ...valueStyle, whiteSpace: 'pre-wrap', margin: 0, color: colors.textMuted }}>
              {item.notes}
            </p>
          )}
        </div>
      )}

      <div style={{ flex: 1 }} />

      {/* Action buttons */}
      <div style={{ borderTop: `1px solid ${colors.border}`, paddingTop: '20px', marginTop: '8px' }}>
        {editing ? (
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={handleSave}
              disabled={saving}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: saving ? colors.surface2 : colors.accent,
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button
              onClick={cancelEdit}
              disabled={saving}
              style={{
                flex: 1,
                padding: '10px',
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
        ) : (
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={startEdit}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: colors.surface2,
                color: colors.text,
                border: `1px solid ${colors.border}`,
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: confirmDelete
                  ? 'rgba(239,68,68,0.15)'
                  : 'transparent',
                color: colors.red,
                border: `1px solid ${confirmDelete ? colors.red : colors.border}`,
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: deleting ? 'not-allowed' : 'pointer',
              }}
            >
              {deleting ? 'Deleting…' : confirmDelete ? 'Confirm delete' : 'Delete'}
            </button>
          </div>
        )}
        {confirmDelete && !editing && (
          <button
            onClick={() => setConfirmDelete(false)}
            style={{
              width: '100%',
              marginTop: '8px',
              padding: '8px',
              background: 'none',
              border: 'none',
              color: colors.textMuted,
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            Cancel delete
          </button>
        )}
      </div>
    </div>
  );
}
