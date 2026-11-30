import React, { useEffect, useState } from 'react';
import type { UserProfile } from './types/workout';
import { AUTHORIZED_USERS, INITIAL_USERS, STORAGE_KEY } from './data/presets';
import { WorkoutsTab } from './components/WorkoutsTab';
import { CalendarTab } from './components/CalendarTab';
import { SocialTab } from './components/SocialTab';
import { styles } from './styles/appStyles';

export default function App() {
  const [users, setUsers] = useState<UserProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_USERS;
  });

  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`${STORAGE_KEY}_active_user`);
    } catch {
      return null;
    }
  });

  // טופס התחברות
  const [loginName, setLoginName] = useState('איתן');
  const [loginCode, setLoginCode] = useState('');
  const [loginError, setLoginError] = useState('');

  // הוספת פרופיל משתמש חדש בסרגל העליון
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');

  // ניווט בין לשוניות
  const [activeTab, setActiveTab] = useState<'workouts' | 'calendar' | 'social'>('workouts');
  const [selectedDayId, setSelectedDayId] = useState<string>('day-a');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    } catch {
      // ignore storage errors
    }
  }, [users]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem(`${STORAGE_KEY}_active_user`, currentUserId);
      } else {
        localStorage.removeItem(`${STORAGE_KEY}_active_user`);
      }
    } catch {
      // ignore
    }
  }, [currentUserId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const currentUser = users.find((u) => u.id === currentUserId) || null;

  const updateCurrentUser = (updater: (user: UserProfile) => UserProfile) => {
    if (!currentUserId) return;
    setUsers((prev) => prev.map((u) => (u.id === currentUserId ? updater(u) : u)));
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = loginName.trim();
    const validPass = AUTHORIZED_USERS[trimmed];
    if (validPass && validPass === loginCode.trim()) {
      const existing = users.find((u) => u.name === trimmed);
      if (existing) {
        setCurrentUserId(existing.id);
      } else {
        const created: UserProfile = {
          ...INITIAL_USERS[0],
          id: `user-${Date.now()}`,
          name: trimmed,
        };
        setUsers((prev) => [...prev, created]);
        setCurrentUserId(created.id);
      }
      setLoginError('');
    } else {
      setLoginError('שם משתמש או קוד כניסה שגויים (נסה: איתן / 1234)');
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    const created: UserProfile = {
      ...INITIAL_USERS[0],
      id: `user-${Date.now()}`,
      name: newUserName.trim(),
      strengthXp: 0,
      charismaXp: 0,
    };
    setUsers((prev) => [...prev, created]);
    setCurrentUserId(created.id);
    setNewUserName('');
    setShowAddUser(false);
    showToast(`פרופיל חדש נוצר עבור ${created.name}`);
  };

  // מסך התחברות
  if (!currentUser) {
    return (
      <div style={styles.loginPage}>
        <form onSubmit={handleLogin} style={styles.loginCard}>
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <span style={styles.badge}>APEX GYM & SOCIAL</span>
            <h1 style={{ margin: '10px 0 4px 0', fontSize: '26px' }}>התחברות למערכת</h1>
            <p style={{ margin: 0, fontSize: '13px', color: '#9CA3AF' }}>
              הזן שם משתמש וקוד אישי כדי להיכנס
            </p>
          </div>

          <div style={styles.form}>
            <div>
              <label style={styles.label}>שם משתמש</label>
              <input
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                style={styles.input}
                required
              />
            </div>

            <div>
              <label style={styles.label}>קוד כניסה</label>
              <input
                type="password"
                inputMode="numeric"
                placeholder="1234"
                value={loginCode}
                onChange={(e) => setLoginCode(e.target.value)}
                style={styles.input}
                required
              />
            </div>

            {loginError && <div style={styles.loginErrorBox}>{loginError}</div>}

            <button type="submit" style={styles.loginSubmitBtn}>
              כניסה לאפליקציה
            </button>
          </div>
        </form>
      </div>
    );
  }

  // חישוב רמה ו-XP
  const totalXp = currentUser.strengthXp + currentUser.charismaXp;
  const level = Math.floor(totalXp / 200) + 1;
  const xpInCurrentLevel = totalXp % 200;
  const progressPct = Math.round((xpInCurrentLevel / 200) * 100);

  return (
    <div style={styles.page}>
      <div style={styles.wrapper}>
        {/* סרגל עליון */}
        <header style={styles.topBar}>
          <div>
            <span style={styles.badge}>APEX GYM & SOCIAL</span>
            <h1 style={styles.title}>שלום, {currentUser.name} 💪</h1>
          </div>

          <div style={styles.userSection}>
            <select
              value={currentUser.id}
              onChange={(e) => setCurrentUserId(e.target.value)}
              style={{ ...styles.select, width: 'auto', minWidth: '120px' }}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowAddUser((prev) => !prev)}
              style={styles.addUserBtn}
            >
              + משתמש
            </button>

            <button onClick={() => setCurrentUserId(null)} style={styles.logoutBtn}>
              התנתק
            </button>
          </div>
        </header>

        {showAddUser && (
          <form onSubmit={handleCreateUser} style={styles.addUserForm}>
            <input
              type="text"
              placeholder="שם המשתמש החדש..."
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              style={styles.input}
              required
            />
            <button type="submit" style={styles.primaryBtn}>
              צור פרופיל
            </button>
          </form>
        )}

        {/* כרטיס רמה ו-XP */}
        <section style={styles.statsCard}>
          <div style={styles.statsHeader}>
            <span style={{ fontWeight: 'bold', fontSize: '15px' }}>התקדמות כללית</span>
            <span style={styles.levelBadge}>רמה {level} ({xpInCurrentLevel}/200 XP)</span>
          </div>

          <div style={styles.progressTrack}>
            <div style={{ ...styles.progressFill, width: `${progressPct}%` }} />
          </div>

          <div style={styles.statPills}>
            <div style={styles.pill}>
              <span>🏋️ כוח:</span>
              <strong style={{ color: '#60A5FA' }}>{currentUser.strengthXp} XP</strong>
            </div>
            <div style={styles.pill}>
              <span>🔥 כריזמה:</span>
              <strong style={{ color: '#FBBF24' }}>{currentUser.charismaXp} XP</strong>
            </div>
          </div>
        </section>

        {/* הודעת חיווי */}
        {toastMessage && <div style={styles.moveToastBanner}>{toastMessage}</div>}

        {/* לשוניות ניווט */}
        <nav style={styles.tabs}>
          <button
            onClick={() => setActiveTab('workouts')}
            style={activeTab === 'workouts' ? styles.tabActive : styles.tab}
          >
            🏋️ תוכנית אימונים
          </button>
          <button
            onClick={() => setActiveTab('calendar')}
            style={activeTab === 'calendar' ? styles.tabActive : styles.tab}
          >
            📅 לוח שנה שבועי/חודשי
          </button>
          <button
            onClick={() => setActiveTab('social')}
            style={activeTab === 'social' ? styles.tabActive : styles.tab}
          >
            😎 משימות וביטחון
          </button>
        </nav>

        {/* תוכן הלשונית הפעילה */}
        {activeTab === 'workouts' && (
          <WorkoutsTab
            currentUser={currentUser}
            selectedDayId={selectedDayId}
            setSelectedDayId={setSelectedDayId}
            updateCurrentUser={updateCurrentUser}
            onOpenCalendarTab={() => setActiveTab('calendar')}
            showToast={showToast}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarTab
            currentUser={currentUser}
            updateCurrentUser={updateCurrentUser}
            onOpenWorkoutDay={(dayId) => {
              setSelectedDayId(dayId);
              setActiveTab('workouts');
            }}
            showToast={showToast}
          />
        )}

        {activeTab === 'social' && (
          <SocialTab
            currentUser={currentUser}
            updateCurrentUser={updateCurrentUser}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
}