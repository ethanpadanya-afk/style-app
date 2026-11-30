import React, { useState } from 'react';
import type { SocialMission, UserProfile } from '../types/workout';
import { ICEBREAKERS } from '../data/presets';
import { styles } from '../styles/appStyles';

interface SocialTabProps {
  currentUser: UserProfile;
  updateCurrentUser: (updater: (user: UserProfile) => UserProfile) => void;
  showToast: (msg: string) => void;
}

export const SocialTab: React.FC<SocialTabProps> = ({
  currentUser,
  updateCurrentUser,
  showToast,
}) => {
  const categories = Object.keys(ICEBREAKERS);
  const [selectedCat, setSelectedCat] = useState<string>(categories[0]);
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newMissionDiff, setNewMissionDiff] = useState<'קל' | 'בינוני' | 'מתקדם'>('קל');

  const toggleMission = (mission: SocialMission) => {
    const nextCompleted = !mission.completed;
    updateCurrentUser((u) => ({
      ...u,
      charismaXp: Math.max(0, u.charismaXp + (nextCompleted ? mission.xp : -mission.xp)),
      missions: u.missions.map((m) =>
        m.id === mission.id ? { ...m, completed: nextCompleted } : m
      ),
    }));
    if (nextCompleted) showToast(`+${mission.xp} Charisma XP!`);
  };

  const handleAddCustomMission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMissionTitle.trim()) return;
    const xpMap = { קל: 25, בינוני: 50, מתקדם: 90 };
    const created: SocialMission = {
      id: `m-${Date.now()}`,
      title: newMissionTitle.trim(),
      difficulty: newMissionDiff,
      xp: xpMap[newMissionDiff],
      completed: false,
    };
    updateCurrentUser((u) => ({
      ...u,
      missions: [...u.missions, created],
    }));
    setNewMissionTitle('');
    showToast('משימת ביטחון חדשה נוספה!');
  };

  const copyLine = (line: string) => {
    navigator.clipboard?.writeText(line.replace(/^"|"$/g, ''));
    showToast('המשפט הועתק ללוח!');
  };

  return (
    <div style={styles.gridTwo}>
      {/* צד ימין: משימות ביטחון וכריזמה */}
      <div style={styles.card}>
        <h2 style={styles.cardTitle}>🎯 משימות ביטחון וכריזמה</h2>
        <div style={styles.list}>
          {currentUser.missions.map((m) => (
            <div
              key={m.id}
              onClick={() => toggleMission(m)}
              style={{
                ...styles.missionItem,
                backgroundColor: m.completed ? 'rgba(16, 185, 129, 0.14)' : '#111827',
                borderColor: m.completed ? '#10B981' : '#374151',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '18px' }}>{m.completed ? '✅' : '⬜'}</span>
                <div>
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: 'bold',
                      textDecoration: m.completed ? 'line-through' : 'none',
                      color: m.completed ? '#9CA3AF' : '#F9FAFB',
                    }}
                  >
                    {m.title}
                  </div>
                  <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '2px' }}>
                    רמת קושי: {m.difficulty}
                  </div>
                </div>
              </div>
              <span style={styles.xpTag}>+{m.xp} XP</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCustomMission} style={{ ...styles.form, marginTop: '18px' }}>
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#93C5FD' }}>
            + הוסף משימה אישית חדשה
          </div>
          <input
            type="text"
            placeholder="לדוגמה: לפתוח שיחה עם מישהי בהפסקה..."
            value={newMissionTitle}
            onChange={(e) => setNewMissionTitle(e.target.value)}
            style={styles.input}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <select
              value={newMissionDiff}
              onChange={(e) => setNewMissionDiff(e.target.value as 'קל' | 'בינוני' | 'מתקדם')}
              style={styles.select}
            >
              <option value="קל">רמה: קל (+25 XP)</option>
              <option value="בינוני">רמה: בינוני (+50 XP)</option>
              <option value="מתקדם">רמה: מתקדם (+90 XP)</option>
            </select>
            <button type="submit" style={styles.primaryBtn}>
              הוסף
            </button>
          </div>
        </form>
      </div>

      {/* צד שמאל: משפטי פתיחה וטיפים */}
      <div style={styles.card}>
        <h2 style={styles.cardTitle}>💬 משפטי פתיחה וטיפים טבעיים</h2>
        <div style={styles.categoryRow}>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              style={selectedCat === cat ? styles.catBtnActive : styles.catBtn}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={styles.list}>
          {(ICEBREAKERS[selectedCat] || []).map((item, idx) => (
            <div key={idx} style={styles.icebreakerCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', color: '#93C5FD', fontWeight: 'bold' }}>
                  {item.situation}
                </span>
                <button onClick={() => copyLine(item.line)} style={styles.copyBtn}>
                  📋 העתק
                </button>
              </div>
              <div style={{ fontSize: '15px', fontWeight: 'bold', margin: '8px 0', color: '#FFF' }}>
                {item.line}
              </div>
              <div style={{ fontSize: '12px', color: '#D1D5DB', lineHeight: 1.5 }}>
                💡 {item.tip}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};