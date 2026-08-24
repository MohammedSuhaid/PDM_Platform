import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { fireConfetti } from '../utils/confetti';

const PRIVILEGES = [
  { id: 'highlight_profile', name: '✨ Highlighted Profile Badge', cost: 50, description: 'Golden border and priority placement in tutor discovery.' },
  { id: 'custom_theme', name: '🎨 Custom Dark Neon Theme', cost: 75, description: 'Unlock vibrant cyber-neon editor palettes.' },
  { id: 'double_reputation', name: '⚡ 2x Elo Reputation Boost (7 Days)', cost: 120, description: 'Earn double Elo points from positive peer reviews.' }
];

export default function PrivilegeShopPage() {
  const { user, updateCurrentUser } = useAuth();
  const { showToast } = useToast();
  const [buying, setBuying] = useState(false);

  const handlePurchase = async (privilege) => {
    if (!user || user.tokenBalance < privilege.cost) {
      showToast({
        type: 'warning',
        title: 'Insufficient Balance',
        message: `You need ${privilege.cost} pts, but only have ${user?.tokenBalance || 0} pts.`
      });
      return;
    }

    try {
      setBuying(true);
      const res = await api.post('/tokens/purchase', {
        privilegeName: privilege.name,
        cost: privilege.cost
      });
      updateCurrentUser({ tokenBalance: res.data.tokenBalance });
      fireConfetti({ particleCount: 65, spread: 75 });
      showToast({
        type: 'success',
        title: '🎉 Privilege Unlocked!',
        message: `Successfully purchased ${privilege.name}. New Balance: 🪙 ${res.data.tokenBalance} pts`
      });
    } catch (err) {
      console.error('Error purchasing privilege:', err);
      showToast({
        type: 'error',
        title: 'Purchase Failed',
        message: err.response?.data?.message || 'Could not complete transaction'
      });
    } finally {
      setBuying(false);
    }
  };

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>🪙 Skill Point Privilege Shop</h2>
          <p style={{ color: 'var(--text-muted)' }}>Spend earned points from tutoring and explanations on exclusive perks</p>
        </div>
        <span className="badge badge-gold" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
          Your Balance: 🪙 {user?.tokenBalance || 0} pts
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {PRIVILEGES.map((p) => (
          <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>{p.name}</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>{p.description}</p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-primary">🪙 {p.cost} pts</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handlePurchase(p)}
                disabled={buying || (user?.tokenBalance || 0) < p.cost}
              >
                Unlock Privilege
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
