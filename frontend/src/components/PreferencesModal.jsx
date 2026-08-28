import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const AVAILABLE_TOPICS = [
  'JavaScript', 'Python', 'React', 'Node.js',
  'Data Structures', 'Algorithms', 'Machine Learning',
  'System Design', 'DevOps', 'SQL', 'Cybersecurity', 'UI/UX Design'
];

export default function PreferencesModal({ isOpen, onClose, onComplete }) {
  const { user, updateCurrentUser } = useAuth();
  const { showToast } = useToast();

  const [selectedTopics, setSelectedTopics] = useState(user?.preferences?.topics || ['JavaScript', 'Algorithms']);
  const [skillsTeach, setSkillsTeach] = useState((user?.skillsTeach || []).join(', '));
  const [skillsLearn, setSkillsLearn] = useState((user?.skillsLearn || []).join(', '));
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const toggleTopic = (topic) => {
    if (selectedTopics.includes(topic)) {
      setSelectedTopics(selectedTopics.filter((t) => t !== topic));
    } else {
      setSelectedTopics([...selectedTopics, topic]);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const teachArr = skillsTeach.split(',').map((s) => s.trim()).filter(Boolean);
      const learnArr = skillsLearn.split(',').map((s) => s.trim()).filter(Boolean);

      const res = await api.put('/users/me', {
        preferences: {
          hasCompletedOnboarding: true,
          topics: selectedTopics
        },
        skillsTeach: teachArr.length > 0 ? teachArr : selectedTopics.slice(0, 2),
        skillsLearn: learnArr.length > 0 ? learnArr : selectedTopics.slice(2, 4)
      });

      updateCurrentUser(res.data);
      showToast?.({
        type: 'success',
        title: '🎯 Preferences Saved',
        message: 'Your peer matching and feed algorithms have been tailored!'
      });
      onComplete?.(res.data);
      onClose();
    } catch (err) {
      console.error('Error saving preferences:', err);
      showToast?.({
        type: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || 'Could not save preferences'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.8)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem'
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: '560px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          border: '1px solid var(--accent-primary, #6366f1)',
          animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)' }}>
              ✨ Welcome to NexusEdu!
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Select your interests and skills to personalize your tutoring matches and feed.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={onClose}
            aria-label="Close preferences modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Topic Pills */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              📚 Select Topics of Interest ({selectedTopics.length} selected)
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {AVAILABLE_TOPICS.map((topic) => {
                const isSelected = selectedTopics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className={`btn btn-xs ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                    style={{ borderRadius: '999px', fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}
                  >
                    {isSelected ? '✓ ' : '+ '} {topic}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skills Teach */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.3rem' }}>
              🎓 What skills can you teach or explain? (Optional)
            </label>
            <input
              className="input"
              placeholder="e.g. JavaScript, Algorithms, React (comma-separated)"
              value={skillsTeach}
              onChange={(e) => setSkillsTeach(e.target.value)}
            />
          </div>

          {/* Skills Learn */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.3rem' }}>
              🎯 What skills do you want to learn?
            </label>
            <input
              className="input"
              placeholder="e.g. System Design, Python, Machine Learning (comma-separated)"
              value={skillsLearn}
              onChange={(e) => setSkillsLearn(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose} disabled={saving}>
              Skip for Now
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? 'Saving...' : '🚀 Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
