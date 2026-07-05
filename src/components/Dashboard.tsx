import React, { useState } from 'react';
import type { User, Group, Task, MoodLog, AppNotification } from '../types';
import { db } from '../db';
import { Copy, Check, Heart, AlertCircle, Sparkles } from 'lucide-react';

interface DashboardProps {
  currentUser: User;
  allUsers: User[];
  group: Group | null;
  tasks: Task[];
  onRefresh: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  currentUser,
  allUsers,
  group,
  tasks,
  onRefresh
}) => {
  const [copied, setCopied] = useState(false);
  
  // Mood inputs
  const [selectedEmoji, setSelectedEmoji] = useState(currentUser.mood || '😊');
  const [moodNote, setMoodNote] = useState(currentUser.moodNote || '');
  const [isUpdatingMood, setIsUpdatingMood] = useState(false);

  // Emojis options
  const moodOptions = [
    { emoji: '😊', label: 'Happy' },
    { emoji: '🧠', label: 'Focused' },
    { emoji: '😴', label: 'Tired' },
    { emoji: '😤', label: 'Stressed' },
    { emoji: '🤒', label: 'Unwell' }
  ];

  const handleCopyCode = () => {
    if (!group) return;
    navigator.clipboard.writeText(group.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMoodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Update active user's mood
    const users = db.getUsers();
    const updatedUsers = users.map(u => {
      if (u.id === currentUser.id) {
        return {
          ...u,
          mood: selectedEmoji,
          moodNote: moodNote || 'Doing fine!',
          moodUpdatedAt: new Date().toISOString()
        };
      }
      return u;
    });
    db.setUsers(updatedUsers);

    // Save to MoodLog history
    if (group) {
      const moods = db.getMoods();
      const newLog: MoodLog = {
        id: `mood-${Date.now()}`,
        userId: currentUser.id,
        groupId: group.id,
        emoji: selectedEmoji,
        note: moodNote || 'Doing fine!',
        timestamp: new Date().toISOString()
      };
      db.setMoods([...moods, newLog]);
    }

    setIsUpdatingMood(false);
    onRefresh();
  };

  const handleSendNudge = (targetUser: User) => {
    if (targetUser.id === currentUser.id || !group) return;

    // Send a support nudge as a notification
    const notifications = db.getNotifications();
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      groupId: group.id,
      message: `${currentUser.avatar} ${currentUser.username} sent a support hug to ${targetUser.avatar} ${targetUser.username}! ❤️`,
      timestamp: new Date().toISOString(),
      readBy: []
    };
    db.setNotifications([newNotif, ...notifications]);
    
    // Alert the user with a browser notice if supported
    if (Notification.permission === 'granted') {
      new Notification('CareLoop Nudge', {
        body: `You sent a warm hug to ${targetUser.username}!`,
        icon: '/favicon.svg'
      });
    }

    alert(`Warm support hug sent to ${targetUser.username}! ❤️`);
    onRefresh();
  };

  // Calculate task completions per user
  const getUserTaskStats = (userId: string) => {
    const userTasks = tasks.filter(t => t.assignedTo === userId && !t.isStreakHabit);
    const completed = userTasks.filter(t => t.completed).length;
    const total = userTasks.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, percent };
  };

  // Group members
  const members = allUsers.filter(u => group?.memberIds.includes(u.id));

  return (
    <div style={{ width: '100%' }}>
      {/* Hello Greeting */}
      <div style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          Hello, {currentUser.username} <span style={{ fontSize: '1.5rem' }}>{currentUser.avatar}</span>
        </h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
          Ready to go? Your loop is looking good today.
        </p>
      </div>

      {/* Quote Banner */}
      <div style={{
        backgroundColor: 'var(--color-primary-light)',
        border: '1px solid var(--color-accent)',
        borderRadius: '16px',
        padding: '1rem',
        marginBottom: '1.5rem',
        textAlign: 'center',
        fontSize: '0.95rem',
        color: 'var(--color-text)',
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px'
      }}>
        <Heart size={14} style={{ color: 'var(--color-primary)', fill: 'var(--color-primary)' }} />
        <span>"Little check-ins, big love."</span>
        <Heart size={14} style={{ color: 'var(--color-primary)', fill: 'var(--color-primary)' }} />
      </div>

      {/* Invite Code Panel */}
      {group ? (
        <div className="card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--color-text-muted)', fontWeight: 700 }}>
              Your Family Loop Group
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-primary)' }}>{group.name}</span>
              <span style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Code: <strong>{group.inviteCode}</strong></span>
            </div>
          </div>
          <button 
            onClick={handleCopyCode} 
            className="btn btn-secondary" 
            style={{ padding: '0.5rem 0.8rem', fontSize: '0.85rem', borderRadius: '12px' }}
          >
            {copied ? <Check size={14} style={{ color: 'var(--color-green)' }} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Invite Code'}
          </button>
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
          <AlertCircle size={24} style={{ color: 'var(--color-primary)', marginBottom: '8px' }} />
          <h3>You aren't in a Loop!</h3>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: '4px 0 12px' }}>
            Join a family loop using the Demo Panel or log out to create one.
          </p>
        </div>
      )}

      {/* Mood Check-In Section */}
      <div className="card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem' }}>
          <Sparkles size={18} style={{ color: 'var(--color-primary)' }} />
          Mood check-in
        </h3>
        
        {!isUpdatingMood ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '2.5rem', backgroundColor: 'var(--bg-beige)', padding: '6px 12px', borderRadius: '12px' }}>
                {currentUser.mood || '😊'}
              </span>
              <div>
                <p style={{ fontWeight: 700, fontSize: '0.95rem' }}>How are you feeling today?</p>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                  {currentUser.moodNote ? `"${currentUser.moodNote}"` : 'No status note set'}
                </p>
              </div>
            </div>
            <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => setIsUpdatingMood(true)}>
              Update
            </button>
          </div>
        ) : (
          <form onSubmit={handleMoodSubmit}>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem' }}>
              Select an emoji that reflects your feeling:
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '1rem' }}>
              {moodOptions.map(m => (
                <button
                  key={m.emoji}
                  type="button"
                  onClick={() => setSelectedEmoji(m.emoji)}
                  style={{
                    flex: 1,
                    padding: '0.75rem 0.5rem',
                    fontSize: '1.8rem',
                    border: '2px solid',
                    borderColor: selectedEmoji === m.emoji ? 'var(--color-primary)' : 'var(--color-border)',
                    borderRadius: '16px',
                    backgroundColor: selectedEmoji === m.emoji ? 'var(--color-primary-light)' : '#ffffff',
                    cursor: 'pointer',
                    transition: 'transform 0.1s ease',
                    transform: selectedEmoji === m.emoji ? 'scale(1.05)' : 'none'
                  }}
                  title={m.label}
                >
                  {m.emoji}
                </button>
              ))}
            </div>
            
            <div className="input-group">
              <label>Add a short note (optional)</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Excited for school, tired but happy..."
                value={moodNote}
                onChange={e => setMoodNote(e.target.value)}
                maxLength={60}
              />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
              <button type="button" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => setIsUpdatingMood(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}>
                Save Check-in
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Family Members Panel */}
      <div className="card">
        <h3 style={{ marginBottom: '1.25rem' }}>Family Loop Members</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {members.map(member => {
            const stats = getUserTaskStats(member.id);
            const isSelf = member.id === currentUser.id;
            
            return (
              <div 
                key={member.id} 
                style={{ 
                  padding: '1rem', 
                  border: '1px solid var(--color-border)', 
                  borderRadius: '16px',
                  backgroundColor: isSelf ? '#fffdfa' : '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.8rem' }}>{member.avatar}</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {member.username} 
                        {isSelf && <span style={{ color: 'var(--color-primary)', fontSize: '0.75rem' }}>(You)</span>}
                      </div>
                      <span className={`badge badge-${member.role.toLowerCase()}`}>
                        {member.role}
                      </span>
                    </div>
                  </div>
                  
                  {/* Mood Status Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span 
                      style={{ 
                        fontSize: '1.25rem', 
                        backgroundColor: 'var(--bg-beige)', 
                        padding: '4px 8px', 
                        borderRadius: '8px' 
                      }} 
                      title={member.moodNote || 'No mood details'}
                    >
                      {member.mood || '❓'}
                    </span>
                    
                    {!isSelf && (
                      <button 
                        onClick={() => handleSendNudge(member)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--color-primary)',
                          padding: '4px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'var(--color-primary-light)'
                        }}
                        title={`Send support nudge to ${member.username}`}
                      >
                        <Heart size={14} style={{ fill: 'currentColor' }} />
                      </button>
                    )}
                  </div>
                </div>

                {member.moodNote && (
                  <p style={{ fontStyle: 'italic', fontSize: '0.85rem', color: 'var(--color-text-muted)', paddingLeft: '2.4rem' }}>
                    "{member.moodNote}"
                  </p>
                )}

                {/* Progress bar */}
                <div style={{ marginTop: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                    <span>Checklist Progress</span>
                    <span>{stats.completed}/{stats.total} Tasks ({stats.percent}%)</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-beige)', borderRadius: '9999px', overflow: 'hidden' }}>
                    <div 
                      style={{ 
                        width: `${stats.percent}%`, 
                        height: '100%', 
                        backgroundColor: stats.percent === 100 ? 'var(--color-green)' : 'var(--color-primary)',
                        borderRadius: '9999px',
                        transition: 'width 0.4s ease'
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
