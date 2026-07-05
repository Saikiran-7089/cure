import { useState, useEffect } from 'react';
import type { User, Group, Task, ShoppingItem } from './types';
import { db, seedDatabase } from './db';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Checklist } from './components/Checklist';
import { ShoppingList } from './components/ShoppingList';
import { Streaks } from './components/Streaks';
import { Reminders } from './components/Reminders';
import { WeeklyDigest } from './components/WeeklyDigest';
import { DemoBar } from './components/DemoBar';
import { 
  Home, 
  CheckSquare, 
  ShoppingCart, 
  Flame, 
  Bell, 
  Sparkles, 
  LogOut, 
  Heart
} from 'lucide-react';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [group, setGroup] = useState<Group | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>([]);
  const [activeTab, setActiveTab] = useState<'home' | 'checklist' | 'shopping' | 'streaks' | 'reminders' | 'digest'>('home');
  const [toastAlerts, setToastAlerts] = useState<{ id: string; message: string }[]>([]);

  // 1. Initial Load and Seed database
  useEffect(() => {
    seedDatabase(false); // seed if empty
    refreshAppState();
  }, []);

  // 2. Synchronize App States
  const refreshAppState = () => {
    const loadedUsers = db.getUsers();
    setAllUsers(loadedUsers);

    const currentId = db.getCurrentUserId();
    if (currentId) {
      const matchedUser = loadedUsers.find(u => u.id === currentId);
      if (matchedUser) {
        setCurrentUser(matchedUser);
        
        // Find Group
        if (matchedUser.groupId) {
          const groups = db.getGroups();
          const matchedGroup = groups.find(g => g.id === matchedUser.groupId);
          setGroup(matchedGroup || null);
        } else {
          setGroup(null);
        }
      } else {
        setCurrentUser(null);
        setGroup(null);
      }
    } else {
      setCurrentUser(null);
      setGroup(null);
    }

    setTasks(db.getTasks());
    setShoppingItems(db.getShopping());
  };

  // 3. Dev Helper - Switch User Context
  const handleUserSwitch = (userId: string) => {
    db.setCurrentUserId(userId);
    refreshAppState();
  };

  // 4. Log out Action
  const handleLogout = () => {
    db.setCurrentUserId(null);
    setCurrentUser(null);
    setGroup(null);
    setActiveTab('home');
  };

  // 5. Periodic Reminder Alarm Engine
  // Checks active tasks and schedules reminders
  useEffect(() => {
    if (!currentUser) return;

    const interval = setInterval(() => {
      const allCurrentTasks = db.getTasks();
      const now = new Date();
      let hasUpdates = false;

      const updatedTasks = allCurrentTasks.map(task => {
        // Trigger reminder if it belongs to group, assigned to user, is pending, has interval configured
        if (
          task.groupId === currentUser.groupId &&
          task.assignedTo === currentUser.id &&
          !task.completed &&
          task.intervalMinutes !== null
        ) {
          const minutesConfigured = task.intervalMinutes;
          const lastNotified = task.lastNotifiedAt ? new Date(task.lastNotifiedAt) : null;
          
          // Determine if we should notify (either first time, or interval passed)
          const shouldNotify = !lastNotified || (now.getTime() - lastNotified.getTime()) > (minutesConfigured * 60 * 1000);

          if (shouldNotify) {
            triggerChimeAlarm(task.title);
            hasUpdates = true;
            return {
              ...task,
              lastNotifiedAt: now.toISOString()
            };
          }
        }
        return task;
      });

      if (hasUpdates) {
        db.setTasks(updatedTasks);
        setTasks(updatedTasks);
      }
    }, 8000); // Check every 8 seconds in the background

    return () => clearInterval(interval);
  }, [currentUser]);

  // Synthesize a chimer alarm sound using Web Audio API
  const triggerChimeAlarm = (taskTitle: string) => {
    // Add toast banner
    const toastId = `toast-${Date.now()}`;
    const newToast = { id: toastId, message: `⏰ Time to complete: "${taskTitle}"!` };
    setToastAlerts(prev => [newToast, ...prev]);

    // Request browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('CareLoop Reminder Alert', {
        body: `It's time to log your task: "${taskTitle}"!`,
        icon: '/favicon.svg'
      });
    }

    // Play Synthesized Glass Chime
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, audioCtx.currentTime); // C6 tone
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.7);
    } catch {
      // Audio fallback
    }

    // Auto dismiss toast after 6 seconds
    setTimeout(() => {
      setToastAlerts(prev => prev.filter(t => t.id !== toastId));
    }, 6000);
  };

  // Dismiss Toast Manual
  const dismissToast = (id: string) => {
    setToastAlerts(prev => prev.filter(t => t.id !== id));
  };

  if (!currentUser) {
    return (
      <div className="app-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Toast Overlay */}
        <div className="toast-container">
          {toastAlerts.map(toast => (
            <div key={toast.id} className="toast" onClick={() => dismissToast(toast.id)} style={{ cursor: 'pointer' }}>
              <Bell size={18} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 700 }}>Loop Alert</div>
                <div>{toast.message}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="auth-viewport">
          <Auth onLoginSuccess={(u) => setCurrentUser(u)} onRefresh={refreshAppState} />
        </div>

        <DemoBar 
          currentUser={currentUser} 
          allUsers={allUsers} 
          onUserChange={handleUserSwitch} 
          onRefresh={refreshAppState} 
        />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Toast Overlay */}
      <div className="toast-container">
        {toastAlerts.map(toast => (
          <div key={toast.id} className="toast" onClick={() => dismissToast(toast.id)} style={{ cursor: 'pointer' }}>
            <Bell size={18} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700 }}>Loop Alert</div>
              <div>{toast.message}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Column App View */}
      <div className="app-shell">
        {/* App Header Bar */}
        <header style={{ 
          height: '60px', 
          backgroundColor: '#ffffff', 
          borderBottom: '1px solid var(--color-border)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          padding: '0 1.5rem',
          flexShrink: 0
        }}>
          <div style={{ 
            fontFamily: 'var(--font-title)', 
            fontWeight: 700, 
            fontSize: '1.25rem', 
            color: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            CareLoop <Heart size={16} style={{ fill: 'currentColor' }} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
              {currentUser.username} ({currentUser.role})
            </span>
            <button 
              onClick={handleLogout}
              style={{ 
                background: 'none', 
                border: 'none', 
                cursor: 'pointer', 
                color: 'var(--color-text-muted)',
                display: 'flex',
                alignItems: 'center' 
              }}
              title="Log out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Viewport content */}
        <main className="app-viewport">
          <div className="app-content-max">
            {activeTab === 'home' && (
              <Dashboard 
                currentUser={currentUser} 
                allUsers={allUsers} 
                group={group} 
                tasks={tasks}
                onRefresh={refreshAppState} 
              />
            )}
            {activeTab === 'checklist' && (
              <Checklist 
                currentUser={currentUser} 
                allUsers={allUsers} 
                tasks={tasks} 
                onRefresh={refreshAppState} 
              />
            )}
            {activeTab === 'shopping' && (
              <ShoppingList 
                currentUser={currentUser} 
                allUsers={allUsers} 
                shoppingItems={shoppingItems} 
                onRefresh={refreshAppState} 
              />
            )}
            {activeTab === 'streaks' && (
              <Streaks 
                currentUser={currentUser} 
                allUsers={allUsers} 
                tasks={tasks} 
                onRefresh={refreshAppState} 
              />
            )}
            {activeTab === 'reminders' && (
              <Reminders 
                currentUser={currentUser} 
                onRefresh={refreshAppState} 
              />
            )}
            {activeTab === 'digest' && (
              <WeeklyDigest 
                currentUser={currentUser} 
                allUsers={allUsers} 
                tasks={tasks} 
                onRefresh={refreshAppState} 
              />
            )}
          </div>
        </main>

        {/* Bottom Tab Navigation Bar */}
        <nav className="bottom-nav">
          <button 
            className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => setActiveTab('home')}
          >
            <Home size={20} />
            <span>Home</span>
          </button>
          <button 
            className={`nav-item ${activeTab === 'checklist' ? 'active' : ''}`}
            onClick={() => setActiveTab('checklist')}
          >
            <CheckSquare size={20} />
            <span>Checklist</span>
          </button>
          <button 
            className={`nav-item ${activeTab === 'shopping' ? 'active' : ''}`}
            onClick={() => setActiveTab('shopping')}
          >
            <ShoppingCart size={20} />
            <span>List</span>
          </button>
          <button 
            className={`nav-item ${activeTab === 'streaks' ? 'active' : ''}`}
            onClick={() => setActiveTab('streaks')}
          >
            <Flame size={20} />
            <span>Streaks</span>
          </button>
          <button 
            className={`nav-item ${activeTab === 'reminders' ? 'active' : ''}`}
            onClick={() => setActiveTab('reminders')}
          >
            <Bell size={20} />
            <span>Reminders</span>
          </button>
          <button 
            className={`nav-item ${activeTab === 'digest' ? 'active' : ''}`}
            onClick={() => setActiveTab('digest')}
          >
            <Sparkles size={20} />
            <span>Digest</span>
          </button>
        </nav>
      </div>

      {/* Floating Demo Admin Switching Bar */}
      <DemoBar 
        currentUser={currentUser} 
        allUsers={allUsers} 
        onUserChange={handleUserSwitch} 
        onRefresh={refreshAppState} 
      />
    </div>
  );
}

export default App;
