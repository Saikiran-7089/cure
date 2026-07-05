import React, { useState, useEffect } from 'react';
import type { User } from '../types';
import { db } from '../db';
import { Bell, BellOff, Volume2, Play } from 'lucide-react';

interface RemindersProps {
  currentUser: User;
  onRefresh: () => void;
}

interface ReminderPreset {
  id: string;
  title: string;
  intervalText: string;
  icon: string;
  defaultMinutes: number;
}

export const Reminders: React.FC<RemindersProps> = ({ currentUser, onRefresh }) => {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [customText, setCustomText] = useState('');
  const [customMinutes, setCustomMinutes] = useState(5);
  const [activeReminders, setActiveReminders] = useState<{ id: string; title: string; triggerTime: string; interval: number }[]>([]);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
    
    // Load existing active reminders from state
    const saved = localStorage.getItem('careloop_active_reminder_timers');
    if (saved) {
      try {
        setActiveReminders(JSON.parse(saved));
      } catch {
        setActiveReminders([]);
      }
    }
  }, []);

  const saveRemindersToStorage = (list: typeof activeReminders) => {
    localStorage.setItem('careloop_active_reminder_timers', JSON.stringify(list));
    setActiveReminders(list);
  };

  const requestPermission = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then((perm) => {
        setPermission(perm);
        if (perm === 'granted') {
          playChime();
          new Notification('CareLoop Reminders', {
            body: 'Browser notifications enabled successfully!',
            icon: '/favicon.svg'
          });
        }
      });
    } else {
      alert('This browser does not support desktop notifications.');
    }
  };

  // Synthesize a beautiful chimer sound using Web Audio API!
  const playChime = () => {
    if (isMuted) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Tone 1: High chime
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
      gain1.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
      
      // Tone 2: Harmonious fifth
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1320, audioCtx.currentTime + 0.1); // E6
      gain2.gain.setValueAtTime(0.08, audioCtx.currentTime + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);

      osc1.start();
      osc2.start();
      osc1.stop(audioCtx.currentTime + 0.6);
      osc2.stop(audioCtx.currentTime + 0.7);
    } catch (e) {
      console.warn('Web Audio API chime failed to play:', e);
    }
  };

  // Preset triggers
  const presets: ReminderPreset[] = [
    { id: 'water', title: 'Drink water 💧', intervalText: 'Every 2 hours', icon: '💧', defaultMinutes: 120 },
    { id: 'stretch', title: 'Take a break 🧘', intervalText: 'Every 3 hours', icon: '🧘', defaultMinutes: 180 },
    { id: 'snack', title: 'Eat healthy snack 🍎', intervalText: 'Every 4 hours', icon: '🍎', defaultMinutes: 240 }
  ];

  const handleTogglePreset = (preset: ReminderPreset) => {
    const exists = activeReminders.some(r => r.id === preset.id);
    let updated;

    if (exists) {
      updated = activeReminders.filter(r => r.id !== preset.id);
    } else {
      const triggerTime = new Date(Date.now() + preset.defaultMinutes * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      updated = [...activeReminders, {
        id: preset.id,
        title: preset.title,
        triggerTime,
        interval: preset.defaultMinutes
      }];
      
      // Simulate immediate confirmation
      triggerLocalNotification(preset.title, `Reminder set to trigger in ${preset.defaultMinutes} minutes.`);
    }

    saveRemindersToStorage(updated);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText) return;

    const rId = `custom-${Date.now()}`;
    const triggerTime = new Date(Date.now() + customMinutes * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const updated = [...activeReminders, {
      id: rId,
      title: customText,
      triggerTime,
      interval: customMinutes
    }];

    saveRemindersToStorage(updated);
    triggerLocalNotification('Reminder Scheduled', `"${customText}" alert is set for ${triggerTime}.`);
    setCustomText('');
  };

  const triggerLocalNotification = (title: string, body: string) => {
    playChime();
    
    // Attempt standard Notification
    if (permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.svg' });
    } else {
      // In-app Alert Fallback
      const notifs = db.getNotifications();
      const newNotif = {
        id: `notif-${Date.now()}`,
        groupId: currentUser.groupId || 'no-group',
        message: `⏰ [Reminder Alert] ${title}: ${body}`,
        timestamp: new Date().toISOString(),
        readBy: []
      };
      db.setNotifications([newNotif, ...notifs]);
      onRefresh();
    }
  };

  const triggerTestAlert = (reminderName: string) => {
    triggerLocalNotification('CareLoop Alarm!', `It's time to: ${reminderName}!`);
  };

  const handleRemoveReminder = (id: string) => {
    const updated = activeReminders.filter(r => r.id !== id);
    saveRemindersToStorage(updated);
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Title */}
      <div style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          Reminders & Alerts <Bell size={24} style={{ color: 'var(--color-primary)' }} />
        </h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
          Stay on top of self-care and chores with browser & chime alerts.
        </p>
      </div>

      {/* Permissions Check */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ 
            backgroundColor: permission === 'granted' ? 'var(--color-green-light)' : 'var(--color-primary-light)', 
            padding: '8px', 
            borderRadius: '50%' 
          }}>
            {permission === 'granted' ? (
              <Bell style={{ color: 'var(--color-green)' }} size={22} />
            ) : (
              <BellOff style={{ color: 'var(--color-primary)' }} size={22} />
            )}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
              {permission === 'granted' ? 'Notifications Enabled' : 'Notifications Blocked/Off'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              {permission === 'granted' ? 'You will receive desktop alert banners.' : 'Alerts will fall back to in-app notification bars.'}
            </div>
          </div>
        </div>

        {permission !== 'granted' && (
          <button onClick={requestPermission} className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
            Enable
          </button>
        )}
      </div>

      {/* Quick Preset Toggles */}
      <div className="card">
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Preset Self-Care Reminders</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {presets.map(preset => {
            const isActive = activeReminders.some(r => r.id === preset.id);
            return (
              <div key={preset.id} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                backgroundColor: isActive ? 'var(--color-primary-light)' : '#ffffff'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '1.5rem' }}>{preset.icon}</span>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{preset.title}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>
                      {preset.intervalText}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button 
                    onClick={() => triggerTestAlert(preset.title)}
                    className="btn btn-secondary"
                    style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '2px' }}
                    title="Simulate immediate chime trigger"
                  >
                    <Play size={10} /> Test
                  </button>
                  
                  <button
                    onClick={() => handleTogglePreset(preset)}
                    className="btn"
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      backgroundColor: isActive ? 'var(--color-primary)' : '#ffffff',
                      color: isActive ? '#ffffff' : 'var(--color-text)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px'
                    }}
                  >
                    {isActive ? 'Active' : 'Enable'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Audio synthesizer settings */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Volume2 size={16} style={{ color: 'var(--color-primary)' }} />
          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Synthesized Audio Chimes</span>
        </div>
        <button 
          onClick={() => setIsMuted(!isMuted)} 
          className="btn btn-secondary"
          style={{ padding: '4px 8px', fontSize: '0.75rem' }}
        >
          {isMuted ? '🔇 Muted' : '🔊 Playing'}
        </button>
      </div>

      {/* Custom Reminder Form */}
      <div className="card">
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Schedule Custom Reminder</h3>
        <form onSubmit={handleAddCustom} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Reminder Message</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Turn off oven, Call grandma, Eat lunch..."
              value={customText}
              onChange={e => setCustomText(e.target.value)}
              required
            />
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Interval (Minutes from now)</label>
            <select
              className="input-field"
              value={customMinutes}
              onChange={e => setCustomMinutes(Number(e.target.value))}
            >
              <option value="1">1 minute (Quick Demo Test)</option>
              <option value="5">5 minutes</option>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">1 hour</option>
              <option value="180">3 hours</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Add Custom Reminder
          </button>
        </form>
      </div>

      {/* Active Scheduled Reminders */}
      <div className="card">
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Active Timers ({activeReminders.length})</h3>
        {activeReminders.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem', fontStyle: 'italic', padding: '1rem' }}>
            No custom reminder alerts scheduled yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {activeReminders.map(r => (
              <div key={r.id} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.5rem 0.75rem',
                borderBottom: '1px solid var(--color-border)',
                fontSize: '0.9rem'
              }}>
                <div>
                  <span style={{ fontWeight: 700 }}>{r.title}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>
                    Scheduled for: <strong>{r.triggerTime}</strong> (in {r.interval}m)
                  </span>
                </div>
                
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button 
                    onClick={() => triggerTestAlert(r.title)}
                    className="btn btn-secondary"
                    style={{ padding: '2px 6px', fontSize: '0.75rem' }}
                  >
                    Trigger
                  </button>
                  <button 
                    onClick={() => handleRemoveReminder(r.id)}
                    className="btn-text" 
                    style={{ color: 'var(--color-red)', fontSize: '0.8rem', textDecoration: 'none' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
