/**
 * PrivilegeShopPage.jsx
 *
 * F36 — Privilege Shop Page (Member 4).
 * Displays user's token balance, the privilege catalog, active unlocks,
 * and allows spending tokens to unlock premium perks.
 */

import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function PrivilegeCard({ item, balance, owned, onPurchase, purchasing }) {
  const canAfford = balance >= item.cost;

  return (
    <div className="card" style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      gap: '1rem',
      borderRadius: '12px',
      padding: '1.25rem',
      background: 'var(--bg-card, #1e293b)',
      border: owned ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.1)'
    }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{item.name}</h3>
          {owned && <span className="badge badge-green">✓ Active</span>}
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.4' }}>{item.description}</p>
      </div>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        paddingTop: '0.75rem'
      }}>
        <div>
          <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-primary, #6366f1)' }}>
            🪙 {item.cost}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.3rem' }}>tokens</span>
          {item.durationDays && (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.durationDays} days access</div>
          )}
        </div>

        {owned ? (
          <span style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 600 }}>Unlocked</span>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!canAfford || purchasing}
            onClick={() => onPurchase(item.id)}
            title={!canAfford ? 'Insufficient tokens' : 'Unlock privilege'}
          >
            {purchasing ? 'Unlocking…' : 'Unlock Perk'}
          </button>
        )}
      </div>
    </div>
  );
}

const FALLBACK_CATALOG = [
  {
    id: 'highlight_explanation_7d',
    name: 'Highlight Explanation (7 Days)',
    description: 'Pin one of your explanations to the top of browse & search results for a week.',
    cost: 100,
    durationDays: 7,
  },
  {
    id: 'verified_tutor_badge',
    name: 'Verified Tutor Badge',
    description: 'Permanent verification badge shown on your profile, discovery cards, and session listings.',
    cost: 500,
    durationDays: null,
  },
  {
    id: 'priority_tutoring_queue',
    name: 'Priority Tutoring Queue (14 Days)',
    description: 'Bumps your profile toward the top of discovery feeds for skills you teach.',
    cost: 150,
    durationDays: 14,
  },
  {
    id: 'custom_avatar_frame',
    name: 'Custom Golden Avatar Frame',
    description: 'Cosmetic frame for your profile avatar.',
    cost: 50,
    durationDays: null,
  },
];

export default function PrivilegeShopPage() {
  const { user, updateCurrentUser } = useAuth();
  const [balance, setBalance] = useState(user?.tokenBalance ?? 100);
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG);
  const [ownedIds, setOwnedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [purchasingId, setPurchasingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [balRes, catRes, mineRes] = await Promise.all([
        api.get('/tokens/balance').catch(() => ({ data: { balance: user?.tokenBalance ?? 100 } })),
        api.get('/tokens/shop').catch(() => ({ data: { catalog: FALLBACK_CATALOG } })),
        api.get('/tokens/shop/mine').catch(() => ({ data: { privileges: [] } }))
      ]);

      const currentBalance = typeof balRes.data?.balance === 'number'
        ? balRes.data.balance
        : (user?.tokenBalance ?? 100);
      setBalance(currentBalance);

      const items = (catRes.data?.catalog && catRes.data.catalog.length > 0)
        ? catRes.data.catalog
        : FALLBACK_CATALOG;
      setCatalog(items);

      const owned = new Set((mineRes.data?.privileges || []).map((p) => p.privilegeId));
      setOwnedIds(owned);
    } catch (err) {
      console.error('Error loading shop data:', err);
      setCatalog(FALLBACK_CATALOG);
    } finally {
      setLoading(false);
    }
  }, [user?.tokenBalance]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handlePurchase(privilegeId) {
    setPurchasingId(privilegeId);
    setError(null);
    setSuccessMsg('');
    try {
      const res = await api.post('/tokens/shop/purchase', { privilegeId });
      setSuccessMsg(`🎉 Perk successfully unlocked: ${res.data.privilege?.name || 'Perk'}!`);
      if (typeof res.data?.tokenBalance === 'number') {
        setBalance(res.data.tokenBalance);
        if (updateCurrentUser) updateCurrentUser({ tokenBalance: res.data.tokenBalance });
      }
      setOwnedIds((prev) => new Set([...prev, privilegeId]));
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Purchase failed');
    } finally {
      setPurchasingId(null);
    }
  }

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '2rem',
        borderBottom: '1px solid var(--border-color, rgba(255,255,255,0.1))',
        paddingBottom: '1.25rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>🛍️ Privilege & Perk Shop</h2>
          <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>
            Spend earned tokens on reputation boosters, verification badges, and priority queues
          </p>
        </div>

        <div style={{
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.15))',
          padding: '0.75rem 1.25rem',
          borderRadius: '12px',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <span style={{ fontSize: '1.5rem' }}>🪙</span>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Available Balance</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-primary, #6366f1)' }}>
              {balance} tokens
            </div>
          </div>
        </div>
      </div>

      {successMsg && (
        <div style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {successMsg}
        </div>
      )}

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', color: 'var(--accent-rose)', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading catalog…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
          {catalog.map((item) => (
            <PrivilegeCard
              key={item.id}
              item={item}
              balance={balance}
              owned={ownedIds.has(item.id)}
              purchasing={purchasingId === item.id}
              onPurchase={handlePurchase}
            />
          ))}
        </div>
      )}
    </div>
  );
}
