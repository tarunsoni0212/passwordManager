import { useEffect, useState, useCallback, CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { Client as StompClient } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

import { fetchVaultItems } from '../api/vault';
import { decrypt } from '../crypto/cryptoService';
import { useAuthStore } from '../store/authStore';
import { useVaultStore } from '../store/vaultStore';
import { DecryptedVaultItem, Category, CATEGORIES } from '../types';

import PasswordCard from '../components/PasswordCard';
import PasswordDetail from '../components/PasswordDetail';
import AddPasswordModal from '../components/AddPasswordModal';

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
  green: '#22c55e',
  yellow: '#f59e0b',
};

const NAV_ICON: Record<string, string> = {
  All: '🔐',
  Work: '💼',
  Social: '👥',
  Finance: '💳',
  Personal: '🏠',
};

interface PlaintextPayload {
  username: string;
  password: string;
  url?: string;
  notes?: string;
}

export default function VaultPage() {
  const navigate = useNavigate();
  const { accessToken, encryptionKey, userId, clearAuth } = useAuthStore();
  const { items, loading, setItems, setLoading } = useVaultStore();

  const [selectedItem, setSelectedItem] = useState<DecryptedVaultItem | null>(null);
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [sidebarHover, setSidebarHover] = useState<string | null>(null);

  // ---- Load & decrypt vault items ----
  const loadVault = useCallback(async () => {
    if (!encryptionKey) return;
    setLoading(true);
    try {
      const rawItems = await fetchVaultItems();
      const decrypted = await Promise.all(
        rawItems.map(async (item) => {
          try {
            const payload = await decrypt<PlaintextPayload>(
              encryptionKey,
              item.encryptedData,
              item.iv
            );
            return {
              ...item,
              username: payload.username ?? '',
              password: payload.password ?? '',
              url: payload.url,
              notes: payload.notes,
            } satisfies DecryptedVaultItem;
          } catch {
            // If decryption fails for an item, return a placeholder
            return {
              ...item,
              username: '[decryption failed]',
              password: '',
            } satisfies DecryptedVaultItem;
          }
        })
      );
      setItems(decrypted);
    } catch (err) {
      console.error('Failed to load vault:', err);
    } finally {
      setLoading(false);
    }
  }, [encryptionKey, setItems, setLoading]);

  useEffect(() => {
    if (!accessToken) {
      navigate('/login');
      return;
    }
    loadVault();
  }, [accessToken, loadVault, navigate]);

  // ---- WebSocket / STOMP real-time sync ----
  useEffect(() => {
    if (!accessToken || !userId) return;

    const stompClient = new StompClient({
      webSocketFactory: () => new SockJS('/ws'),
      onConnect: () => {
        stompClient.subscribe(`/topic/vault/${userId}`, () => {
          // Another device made a change — re-sync
          loadVault();
        });
      },
      onStompError: (frame) => {
        console.warn('STOMP error:', frame);
      },
      reconnectDelay: 5000,
    });

    stompClient.activate();
    return () => {
      stompClient.deactivate();
    };
  }, [accessToken, userId, loadVault]);

  // ---- Filtering ----
  const filteredItems = items.filter((item) => {
    const matchesCategory =
      activeCategory === 'All' || item.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.username.toLowerCase().includes(q) ||
      (item.url?.toLowerCase().includes(q) ?? false);
    return matchesCategory && matchesSearch;
  });

  // Weak passwords: score < 2
  function isWeak(item: DecryptedVaultItem): boolean {
    const pw = item.password;
    if (!pw) return false;
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^a-zA-Z0-9]/.test(pw)) score++;
    return score < 2;
  }

  const weakItems = items.filter(isWeak);

  function categoryCount(cat: Category): number {
    if (cat === 'All') return items.length;
    return items.filter((i) => i.category === cat).length;
  }

  function handleLock() {
    clearAuth();
    navigate('/login');
  }

  function handleSelectItem(item: DecryptedVaultItem) {
    setSelectedItem((prev) => (prev?.id === item.id ? null : item));
  }

  // Sync selectedItem if the store item was updated/deleted
  useEffect(() => {
    if (!selectedItem) return;
    const current = items.find((i) => i.id === selectedItem.id);
    if (!current) {
      setSelectedItem(null);
    } else {
      setSelectedItem(current);
    }
  }, [items, selectedItem?.id]);  // eslint-disable-line react-hooks/exhaustive-deps

  const sidebarStyle: CSSProperties = {
    width: '240px',
    flexShrink: 0,
    backgroundColor: colors.surface,
    borderRight: `1px solid ${colors.border}`,
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    position: 'sticky',
    top: 0,
  };

  const mainStyle: CSSProperties = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    height: '100vh',
    overflow: 'hidden',
  };

  const detailWidth = selectedItem ? '380px' : '0px';

  return (
    <div
      style={{
        display: 'flex',
        backgroundColor: colors.bg,
        minHeight: '100vh',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        color: colors.text,
      }}
    >
      {/* ---- Sidebar ---- */}
      <aside style={sidebarStyle}>
        {/* Logo */}
        <div
          style={{
            padding: '24px 20px 16px',
            borderBottom: `1px solid ${colors.border}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="30" height="30" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="10" fill="#6366f1" />
              <path
                d="M18 8C14.686 8 12 10.686 12 14v2H10a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V18a2 2 0 00-2-2h-2v-2c0-3.314-2.686-6-6-6zm0 2c2.21 0 4 1.79 4 4v2h-8v-2c0-2.21 1.79-4 4-4zm0 10a2 2 0 110 4 2 2 0 010-4z"
                fill="white"
              />
            </svg>
            <span style={{ fontSize: '20px', fontWeight: 800, color: colors.text, letterSpacing: '-0.3px' }}>
              Lockr
            </span>
          </div>
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
          <div style={{ marginBottom: '4px' }}>
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat;
              const count = categoryCount(cat);
              const key = `nav-${cat}`;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  onMouseEnter={() => setSidebarHover(key)}
                  onMouseLeave={() => setSidebarHover(null)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: isActive
                      ? 'rgba(99,102,241,0.15)'
                      : sidebarHover === key
                      ? colors.surface2
                      : 'transparent',
                    color: isActive ? colors.accent : colors.text,
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: isActive ? 600 : 400,
                    marginBottom: '2px',
                    textAlign: 'left',
                    transition: 'all 0.1s',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                    <span style={{ fontSize: '16px' }}>{NAV_ICON[cat]}</span>
                    {cat === 'All' ? 'All Items' : cat}
                  </span>
                  {count > 0 && (
                    <span
                      style={{
                        backgroundColor: isActive
                          ? 'rgba(99,102,241,0.3)'
                          : colors.surface2,
                        color: isActive ? colors.accent : colors.textMuted,
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '1px 7px',
                        borderRadius: '20px',
                        minWidth: '20px',
                        textAlign: 'center',
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Weak passwords */}
            {weakItems.length > 0 && (
              <button
                onClick={() => {
                  setActiveCategory('All');
                  setSearchQuery('');
                  setItems(weakItems);
                }}
                onMouseEnter={() => setSidebarHover('weak')}
                onMouseLeave={() => setSidebarHover(null)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor:
                    sidebarHover === 'weak' ? 'rgba(239,68,68,0.08)' : 'transparent',
                  color: colors.red,
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 500,
                  marginBottom: '2px',
                  textAlign: 'left',
                  marginTop: '8px',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                  <span style={{ fontSize: '16px' }}>⚠️</span>
                  Weak Passwords
                </span>
                <span
                  style={{
                    backgroundColor: 'rgba(239,68,68,0.15)',
                    color: colors.red,
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '1px 7px',
                    borderRadius: '20px',
                  }}
                >
                  {weakItems.length}
                </span>
              </button>
            )}
          </div>
        </nav>

        {/* Lock vault */}
        <div style={{ padding: '16px 10px', borderTop: `1px solid ${colors.border}` }}>
          <button
            onClick={handleLock}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'rgba(239,68,68,0.12)';
              (e.currentTarget as HTMLButtonElement).style.color = colors.red;
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,68,68,0.3)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent';
              (e.currentTarget as HTMLButtonElement).style.color = colors.textMuted;
              (e.currentTarget as HTMLButtonElement).style.borderColor = colors.border;
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '8px',
              border: `1px solid ${colors.border}`,
              backgroundColor: 'transparent',
              color: colors.textMuted,
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              transition: 'all 0.15s',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M17 11H7a2 2 0 00-2 2v7a2 2 0 002 2h10a2 2 0 002-2v-7a2 2 0 00-2-2zM12 17a1 1 0 110-2 1 1 0 010 2zM8 11V7a4 4 0 118 0v4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Lock Vault
          </button>
        </div>
      </aside>

      {/* ---- Main content ---- */}
      <main style={mainStyle}>
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '16px 24px',
            borderBottom: `1px solid ${colors.border}`,
            backgroundColor: colors.surface,
            flexShrink: 0,
          }}
        >
          {/* Search */}
          <div style={{ flex: 1, position: 'relative', maxWidth: '480px' }}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: colors.textMuted,
              }}
            >
              <circle cx="11" cy="11" r="8" stroke={colors.textMuted} strokeWidth="2" />
              <path d="M21 21l-4.35-4.35" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="Search passwords…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                backgroundColor: colors.bg,
                border: `1px solid ${colors.border}`,
                borderRadius: '8px',
                padding: '9px 14px 9px 38px',
                color: colors.text,
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Add button */}
          <button
            onClick={() => setShowAddModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 18px',
              backgroundColor: colors.accent,
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = colors.accentHover;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = colors.accent;
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            Add Password
          </button>
        </div>

        {/* Items + Detail panel */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Items list */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px',
              minWidth: 0,
            }}
          >
            {/* Category heading */}
            <div style={{ marginBottom: '12px', paddingLeft: '4px' }}>
              <h1 style={{ color: colors.text, fontSize: '16px', fontWeight: 700, margin: 0 }}>
                {activeCategory === 'All' ? 'All Items' : activeCategory}
              </h1>
              <span style={{ color: colors.textMuted, fontSize: '12px' }}>
                {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: colors.textMuted }}>
                <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔓</div>
                <p style={{ fontSize: '14px', margin: 0 }}>Decrypting your vault…</p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: colors.textMuted }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>
                  {searchQuery ? '🔍' : '🔐'}
                </div>
                <p style={{ fontSize: '15px', fontWeight: 600, color: colors.text, margin: '0 0 8px' }}>
                  {searchQuery ? 'No results found' : 'No passwords yet'}
                </p>
                <p style={{ fontSize: '13px', margin: 0 }}>
                  {searchQuery
                    ? `No items match "${searchQuery}"`
                    : 'Click "Add Password" to store your first credential'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {filteredItems.map((item) => (
                  <PasswordCard
                    key={item.id}
                    item={item}
                    isSelected={selectedItem?.id === item.id}
                    onClick={handleSelectItem}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Detail panel */}
          <div
            style={{
              width: detailWidth,
              flexShrink: 0,
              overflow: 'hidden',
              transition: 'width 0.2s ease',
            }}
          >
            {selectedItem && (
              <PasswordDetail
                key={selectedItem.id}
                item={selectedItem}
                onClose={() => setSelectedItem(null)}
              />
            )}
          </div>
        </div>
      </main>

      {/* Add password modal */}
      {showAddModal && <AddPasswordModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}
