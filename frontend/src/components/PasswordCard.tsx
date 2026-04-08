import { useState, CSSProperties } from 'react';
import { DecryptedVaultItem } from '../types';

const colors = {
  bg: '#0f172a',
  surface: '#1e293b',
  surface2: '#334155',
  accent: '#6366f1',
  text: '#f1f5f9',
  textMuted: '#94a3b8',
  border: '#334155',
  green: '#22c55e',
  yellow: '#f59e0b',
  red: '#ef4444',
};

const CATEGORY_COLORS: Record<string, string> = {
  Work: '#6366f1',
  Social: '#ec4899',
  Finance: '#22c55e',
  Personal: '#f59e0b',
};

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

interface PasswordCardProps {
  item: DecryptedVaultItem;
  isSelected: boolean;
  onClick: (item: DecryptedVaultItem) => void;
}

export default function PasswordCard({
  item,
  isSelected,
  onClick,
}: PasswordCardProps) {
  const [hovered, setHovered] = useState(false);

  const initials = item.title
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const categoryColor = CATEGORY_COLORS[item.category] ?? colors.accent;

  const cardStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '14px 16px',
    borderRadius: '10px',
    cursor: 'pointer',
    border: `1px solid ${isSelected ? colors.accent : hovered ? colors.surface2 : 'transparent'}`,
    backgroundColor: isSelected
      ? 'rgba(99,102,241,0.12)'
      : hovered
      ? colors.surface
      : 'transparent',
    transition: 'all 0.12s ease',
    userSelect: 'none',
  };

  const avatarStyle: CSSProperties = {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    backgroundColor: `${categoryColor}22`,
    border: `1px solid ${categoryColor}44`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: 700,
    color: categoryColor,
    flexShrink: 0,
    fontFamily: "'Inter', -apple-system, sans-serif",
  };

  return (
    <div
      style={cardStyle}
      onClick={() => onClick(item)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Avatar */}
      <div style={avatarStyle}>{initials || '?'}</div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            color: colors.text,
            fontSize: '14px',
            fontWeight: 600,
            marginBottom: '3px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {item.title}
        </div>
        <div
          style={{
            color: colors.textMuted,
            fontSize: '12px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {item.username
            ? item.username.replace(/(.{2}).*(@.*)/, '$1•••$2')
            : '(no username)'}
        </div>
      </div>

      {/* Right side: category badge + date */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '4px',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            backgroundColor: `${categoryColor}1a`,
            color: categoryColor,
            fontSize: '11px',
            fontWeight: 600,
            padding: '2px 8px',
            borderRadius: '20px',
            border: `1px solid ${categoryColor}33`,
          }}
        >
          {item.category}
        </span>
        <span
          style={{
            color: colors.textMuted,
            fontSize: '11px',
          }}
        >
          {formatDate(item.updatedAt)}
        </span>
      </div>
    </div>
  );
}
