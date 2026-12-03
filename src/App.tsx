import React, { useCallback, useEffect, useState } from 'react';
import type { UserProfile } from './types/workout';
import { INITIAL_USERS, STORAGE_KEY } from './data/presets';
import { WorkoutsTab } from './components/WorkoutsTab';
import { CalendarTab } from './components/CalendarTab';
import { SocialTab } from './components/SocialTab';
import { supabase } from './lib/supabase';
import { styles } from './styles/appStyles';

const SESSION_KEY = `${STORAGE_KEY}_cloud_session`;

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [undoHistory, setUndoHistory] = useState<UserProfile[]>([]);
  const [redoHistory, setRedoHistory] = useState<UserProfile[]>([]);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [usernameInput, setUsernameInput] = useState('איתן');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [initializingSession, setInitializingSession] = useState(true);

  const [syncStatus, setSyncStatus] = useState<'synced' | 'saving' | 'error'>('synced');
  const [activeTab, setActiveTab] = useState<'workouts' | 'calendar' | 'social'>('workouts');
  const [selectedDayId, setSelectedDayId] = useState<string>('day-a');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const fetchUserFromCloud = useCallback(async (username: string) => {
    const { data, error } = await supabase
      .from('user_accounts')
      .select('profile')
      .eq('username', username)
      .maybeSingle();

    if (!error && data?.profile) {
      setCurrentUser(data.profile as UserProfile);
      setSyncStatus('synced');
    }
  }, []);

  // טעינה אוטומטית של המשתמש המחובר בפתיחת האפליקציה
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const savedUsername = localStorage.getItem(SESSION_KEY);
        if (savedUsername) {
          await fetchUserFromCloud(savedUsername);
        }
      } catch {
        // ignore
      } finally {
        setInitializingSession(false);
      }
    };
    restoreSession();
  }, [fetchUserFromCloud]);

  // סנכרון אוטומטי כשחוזרים לאפליקציה בטלפון מהרקע
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && currentUser?.name) {
        fetchUserFromCloud(currentUser.name);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [currentUser?.name, fetchUserFromCloud]);

  // שמירת כל שינוי בענן בזמן אמת + שמירת היסטוריה ל-Undo/Redo
  const updateCurrentUser = (updater: (user: UserProfile) => UserProfile) => {
    setCurrentUser((prev) => {
      if (!prev) return null;
      setUndoHistory((history) => [...history.slice(-19), prev]);
      setRedoHistory([]);
      const updated = updater(prev);
      setSyncStatus('saving');

      supabase
        .from('user_accounts')
        .update({
          profile: updated,
          updated_at: new Date().toISOString(),
        })
        .eq('username', updated.name)
        .then(({ error }) => {
          setSyncStatus(error ? 'error' : 'synced');
        });

      return updated;
    });
  };

  // ביטול הפעולה האחרונה (Undo)
  const handleUndo = () => {
    if (undoHistory.length === 0 || !currentUser) return;
    const previousState = undoHistory[undoHistory.length - 1];
    setUndoHistory((history) => history.slice(0, -1));
    setRedoHistory((history) => [...history.slice(-19), currentUser]);
    setCurrentUser(previousState);
    setSyncStatus('saving');

    supabase
      .from('user_accounts')
      .update({
        profile: previousState,
        updated_at: new Date().toISOString(),
      })
      .eq('username', previousState.name)
      .then(({ error }) => {
        setSyncStatus(error ? 'error' : 'synced');
      });

    showToast('↩️ הפעולה האחרונה בוטלה');
  };

  // שחזור הפעולה שבוטלה קדימה (Redo)
  const handleRedo = () => {
    if (redoHistory.length === 0 || !currentUser) return;
    const nextState = redoHistory[redoHistory.length - 1];
    setRedoHistory((history) => history.slice(0, -1));
    setUndoHistory((history) => [...history.slice(-19), currentUser]);
    setCurrentUser(nextState);
    setSyncStatus('saving');

    supabase
      .from('user_accounts')
      .update({
        profile: nextState,
        updated_at: new Date().toISOString(),
      })
      .eq('username', nextState.name)
      .then(({ error }) => {
        setSyncStatus(error ? 'error' : 'synced');
      });

    showToast('↪️ הפעולה שוחזרה קדימה');
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = usernameInput.trim();
    const trimmedCode = passcodeInput.trim();

    if (!trimmedName || !trimmedCode) {
      setAuthError('יש למלא שם משתמש וקוד כניסה');
      return;
    }

    setAuthLoading(true);
    setAuthError('');

    try {
      const { data: existing, error: fetchError } = await supabase
        .from('user_accounts')
        .select('username, passcode, profile')
        .eq('username', trimmedName)
        .maybeSingle();

      if (fetchError) {
        setAuthError('שגיאת חיבור לענן. ודא שהרצת את פקודת ה-SQL ב-Supabase.');
        setAuthLoading(false);
        return;
      }

      if (authMode === 'register') {
        if (existing) {
          setAuthError('שם המשתמש הזה כבר קיים. בחר שם אחר או עבור להתחברות.');
          setAuthLoading(false);
          return;
        }

        const newProfile: UserProfile = {
          ...INITIAL_USERS[0],
          id: `user-${Date.now()}`,
          name: trimmedName,
          strengthXp: 0,
          charismaXp: 0,
        };

        const { error: insertError } = await supabase.from('user_accounts').insert({
          username: trimmedName,
          passcode: trimmedCode,
          profile: newProfile,
        });

        if (insertError) {
          setAuthError('לא ניתן ליצור משתמש כרגע, נסה שוב.');
          setAuthLoading(false);
          return;
        }

        localStorage.setItem(SESSION_KEY, trimmedName);
        setUndoHistory([]);
        setRedoHistory([]);
        setCurrentUser(newProfile);
        showToast(`ברוך הבא ${trimmedName}! החשבון נשמר בענן.`);
      } else {
        // התחברות למשתמש קיים
        if (existing) {
          if (existing.passcode !== trimmedCode) {
            setAuthError('קוד הכניסה שגוי');
            setAuthLoading(false);
            return;
          }
          localStorage.setItem(SESSION_KEY, trimmedName);
          setUndoHistory([]);
          setRedoHistory([]);
          setCurrentUser(existing.profile as UserProfile);
        } else if (trimmedName === 'איתן' && trimmedCode === '1234') {
          // יצירה אוטומטית ראשונית של המשתמש איתן בענן
          const seedProfile: UserProfile = {
            ...INITIAL_USERS[0],
            name: 'איתן',
          };
          await supabase.from('user_accounts').insert({
            username: 'איתן',
            passcode: '1234',
            profile: seedProfile,
          });
          localStorage.setItem(SESSION_KEY, 'איתן');
          setUndoHistory([]);
          setRedoHistory([]);
          setCurrentUser(seedProfile);
        } else {
          setAuthError('המשתמש לא נמצא. לחץ למעלה על "הרשמה חדשה" כדי לפתוח חשבון.');
        }
      }
    } catch {
      setAuthError('אירעה שגיאה בהתחברות לענן');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setUndoHistory([]);
    setRedoHistory([]);
    setCurrentUser(null);
    setPasscodeInput('');
  };

  if (initializingSession) {
    return (
      <div style={styles.loginPage}>
        <div style={{ color: '#93C5FD', fontSize: '18px', fontWeight: 'bold' }}>
          טוען נתונים מהענן... ☁️
        </div>
      </div>
    );
  }

  // מסך התחברות והרשמה למספר משתמשים
  if (!currentUser) {
    return (
      <div style={styles.loginPage}>
        <form onSubmit={handleAuthSubmit} style={styles.loginCard}>
          <div style={{ textAlign: 'center', marginBottom: '18px' }}>
            <span style={styles.badge}>APEX GYM & SOCIAL • CLOUD</span>
            <h1 style={{ margin: '10px 0 4px 0', fontSize: '25px' }}>
              {authMode === 'login' ? 'התחברות לחשבון' : 'פתיחת משתמש חדש'}
            </h1>
            <p style={{ margin: 0, fontSize: '13px', color: '#9CA3AF' }}>
              כל הנתונים נשמרים בענן ומסתנכרנים בין הטלפון למחשב
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '10px',
                border: '1px solid',
                borderColor: authMode === 'login' ? '#3B82F6' : '#374151',
                backgroundColor: authMode === 'login' ? '#1D4ED8' : '#111827',
                color: '#FFFFFF',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              התחברות
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setUsernameInput('');
                setPasscodeInput('');
                setAuthError('');
              }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '10px',
                border: '1px solid',
                borderColor: authMode === 'register' ? '#10B981' : '#374151',
                backgroundColor: authMode === 'register' ? '#047857' : '#111827',
                color: '#FFFFFF',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              + הרשמה חדשה
            </button>
          </div>

          <div style={styles.form}>
            <div>
              <label style={styles.label}>שם משתמש (אפשר גם בעברית)</label>
              <input
                type="text"
                placeholder="לדוגמה: איתן"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                style={styles.input}
                required
              />
            </div>

            <div>
              <label style={styles.label}>קוד כניסה / סיסמה אישית</label>
              <input
                type="password"
                placeholder="בחר קוד אישי"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                style={styles.input}
                required
              />
            </div>

            {authError && <div style={styles.loginErrorBox}>{authError}</div>}

            <button type="submit" disabled={authLoading} style={styles.loginSubmitBtn}>
              {authLoading
                ? 'מתחבר לענן...'
                : authMode === 'login'
                  ? 'כניסה לאפליקציה'
                  : 'צור חשבון והיכנס'}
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
            <span
              style={{
                fontSize: '12px',
                padding: '6px 10px',
                borderRadius: '999px',
                backgroundColor: '#111827',
                border: '1px solid #374151',
                color:
                  syncStatus === 'error'
                    ? '#F87171'
                    : syncStatus === 'saving'
                      ? '#FBBF24'
                      : '#34D399',
              }}
            >
              {syncStatus === 'error'
                ? '⚠️ שגיאת סנכרון'
                : syncStatus === 'saving'
                  ? '⏳ שומר בענן...'
                  : '☁️ מסונכרן לענן'}
            </span>

            <button
              onClick={handleUndo}
              disabled={undoHistory.length === 0}
              style={{
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid #374151',
                backgroundColor: undoHistory.length > 0 ? '#1E293B' : '#111827',
                color: undoHistory.length > 0 ? '#F9FAFB' : '#6B7280',
                fontWeight: 'bold',
                fontSize: '12px',
                cursor: undoHistory.length > 0 ? 'pointer' : 'not-allowed',
              }}
              title="בטל את הפעולה האחרונה"
            >
              ↩️ חזור אחורה
            </button>

            <button
              onClick={handleRedo}
              disabled={redoHistory.length === 0}
              style={{
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid #374151',
                backgroundColor: redoHistory.length > 0 ? '#1E293B' : '#111827',
                color: redoHistory.length > 0 ? '#F9FAFB' : '#6B7280',
                fontWeight: 'bold',
                fontSize: '12px',
                cursor: redoHistory.length > 0 ? 'pointer' : 'not-allowed',
              }}
              title="שחזר פעולה שבוטלה קדימה"
            >
              ↪️ חזור קדימה
            </button>

            <button
              onClick={() => {
                fetchUserFromCloud(currentUser.name);
                showToast('הנתונים רועננו מהענן');
              }}
              style={{
                padding: '8px 10px',
                borderRadius: '10px',
                border: '1px solid #374151',
                backgroundColor: '#1F2937',
                color: '#E5E7EB',
                fontSize: '12px',
                cursor: 'pointer',
              }}
              title="רענן נתונים ממכשיר אחר"
            >
              🔄 רענן
            </button>

            <button onClick={handleLogout} style={styles.logoutBtn}>
              התנתק
            </button>
          </div>
        </header>

        {/* כרטיס רמה ו-XP */}
        <section style={styles.statsCard}>
          <div style={styles.statsHeader}>
            <span style={{ fontWeight: 'bold', fontSize: '15px' }}>התקדמות כללית</span>
            <span style={styles.levelBadge}>
              רמה {level} ({xpInCurrentLevel}/200 XP)
            </span>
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