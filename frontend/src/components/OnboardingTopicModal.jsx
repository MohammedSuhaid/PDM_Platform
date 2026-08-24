import { useState } from 'react';
import api from '../services/api';

const SUGGESTED_TOPICS = [
  'JavaScript', 'Python', 'React', 'Node.js', 'Data Structures',
  'Algorithms', 'Machine Learning', 'System Design', 'DevOps',
  'SQL', 'Calculus', 'Mobile Dev', 'Cybersecurity', 'UI/UX Design'
];

export default function OnboardingTopicModal({ isOpen, selectedTopics = [], onSave, onClose }) {
  const [topics, setTopics] = useState(selectedTopics);
  const [saving, setSaving] = useState(false);

  if (isOpen === false) return null;

  const toggleTopic = (topic) => {
    setTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.put('/users/me', { skillsLearn: topics });
      if (onSave) onSave(topics);
      alert('🎯 Topic preferences updated! Your feed will now prioritize selected topics.');
    } catch (err) {
      console.error('Error saving topic preferences:', err);
    } finally {
      setSaving(false);
      if (onClose) onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', width: '90%', padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h2 style={{ fontSize: '1.5rem' }}>🎯 Select Preferred Topics</h2>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
        </div>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
          Personalize your Social Feed by selecting topics you want to explore, discuss, and learn.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '2rem' }}>
          {SUGGESTED_TOPICS.map((topic) => {
            const active = topics.includes(topic);
            return (
              <button
                key={topic}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                style={{ borderRadius: '999px', fontSize: '0.85rem' }}
                onClick={() => toggleTopic(topic)}
              >
                {active ? '✓ ' : '+ '}{topic}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
}
