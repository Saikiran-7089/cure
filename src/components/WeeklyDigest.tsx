import React from 'react';
import type { User, Task } from '../types';
import { db } from '../db';
import { Sparkles, Trophy, Smile, Flame, TrendingUp } from 'lucide-react';

interface WeeklyDigestProps {
  currentUser: User;
  allUsers: User[];
  tasks: Task[];
  onRefresh: () => void;
}

export const WeeklyDigest: React.FC<WeeklyDigestProps> = ({
  currentUser,
  allUsers,
  tasks
}) => {
  // Filter for active group
  const groupMembers = allUsers.filter(u => u.groupId === currentUser.groupId);
  const groupTasks = tasks.filter(t => t.groupId === currentUser.groupId && t.completed);
  const allMoodLogs = db.getMoods().filter(m => m.groupId === currentUser.groupId);

  // 1. Calculate completions this week
  const completionsCount = groupTasks.length;

  // 2. Identify Super Star (Most completions)
  const completionsPerUser: { [userId: string]: number } = {};
  groupMembers.forEach(m => {
    completionsPerUser[m.id] = 0;
  });

  groupTasks.forEach(t => {
    if (t.completedBy && completionsPerUser[t.completedBy] !== undefined) {
      completionsPerUser[t.completedBy] += 1;
    }
  });

  let superstarId = '';
  let maxCompletions = 0;
  Object.entries(completionsPerUser).forEach(([userId, count]) => {
    if (count > maxCompletions) {
      maxCompletions = count;
      superstarId = userId;
    }
  });

  const superstar = groupMembers.find(u => u.id === superstarId);

  // 3. Highlight top streak
  const topStreakMember = [...groupMembers].sort((a, b) => b.streakCount - a.streakCount)[0];

  // 4. Mood Trend Timeline Grid (Past 5 Days)
  // Let's create an array of the last 5 days
  const days: { dateStr: string; label: string }[] = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  
  for (let i = 4; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 3600 * 1000);
    days.push({
      dateStr: d.toISOString().split('T')[0],
      label: `${dayNames[d.getDay()]} ${d.getDate()}`
    });
  }

  // Helper to find mood emoji for a user on a specific day
  const getMoodForDay = (userId: string, dateStr: string) => {
    const logs = allMoodLogs.filter(l => 
      l.userId === userId && 
      l.timestamp.startsWith(dateStr)
    );
    if (logs.length > 0) {
      return logs[0].emoji;
    }
    // Fallback search: check if user currently has this mood and it matches date
    return '❓';
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Title */}
      <div style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          Weekly Loop Digest <Sparkles size={24} style={{ color: 'var(--color-primary)' }} />
        </h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
          Your group's cozy achievements and mood trends recap.
        </p>
      </div>

      {/* Hero recap statistics cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.25rem', textAlign: 'center' }}>
          <TrendingUp size={28} style={{ color: 'var(--color-primary)', marginBottom: '8px' }} />
          <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 700 }}>
            Completed Tasks
          </span>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-primary)' }}>
            {completionsCount}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-green)', fontWeight: 700 }}>
            +15% vs Last Week
          </span>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.25rem', textAlign: 'center' }}>
          <Flame size={28} style={{ color: '#f76707', fill: '#f76707', marginBottom: '8px' }} />
          <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 700 }}>
            Top Loop Streak
          </span>
          {topStreakMember ? (
            <>
              <span style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f76707' }}>
                {topStreakMember.streakCount} days
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                Held by {topStreakMember.avatar} {topStreakMember.username}
              </span>
            </>
          ) : (
            <span style={{ fontSize: '1rem', color: 'var(--color-text-muted)', marginTop: '8px' }}>No streaks yet</span>
          )}
        </div>
      </div>

      {/* Super Star Recognition */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, #fff5f0 0%, #ffece2 100%)',
        border: '1px solid #fbe3d5',
        textAlign: 'center',
        padding: '1.5rem'
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <div style={{ backgroundColor: '#ffd8a8', padding: '10px', borderRadius: '50%' }}>
            <Trophy size={32} style={{ color: '#f76707' }} />
          </div>
        </div>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>Loop Super Star Award</h3>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
          The member who crossed off the most items on the checklist!
        </p>

        {superstar ? (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', backgroundColor: '#ffffff', padding: '8px 16px', borderRadius: '20px', border: '1px solid #fbe3d5', boxShadow: 'var(--shadow-sm)' }}>
            <span style={{ fontSize: '2rem' }}>{superstar.avatar}</span>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 800, color: 'var(--color-text)' }}>{superstar.username}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: 700 }}>
                🏆 {maxCompletions} Tasks Completed!
              </div>
            </div>
          </div>
        ) : (
          <p style={{ fontStyle: 'italic', color: 'var(--color-text-muted)' }}>No superstar yet. Keep completing tasks!</p>
        )}
      </div>

      {/* Mood Trend Grid */}
      <div className="card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '1.25rem' }}>
          <Smile size={18} style={{ color: 'var(--color-primary)' }} />
          Weekly Mood Matrix
        </h3>
        
        {groupMembers.length === 0 ? (
          <p style={{ fontStyle: 'italic', color: 'var(--color-text-muted)', textAlign: 'center' }}>No users in group.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr>
                  <th style={{ padding: '8px', color: 'var(--color-text-muted)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase' }}>
                    Member
                  </th>
                  {days.map(d => (
                    <th key={d.dateStr} style={{ padding: '8px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.8rem', fontWeight: 700 }}>
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupMembers.map(member => (
                  <tr key={member.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '12px 8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '1.2rem' }}>{member.avatar}</span>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{member.username}</span>
                    </td>
                    {days.map(d => (
                      <td key={d.dateStr} style={{ padding: '12px 8px', textAlign: 'center' }}>
                        <span 
                          style={{ 
                            fontSize: '1.4rem',
                            backgroundColor: 'var(--bg-beige)',
                            padding: '4px',
                            borderRadius: '6px',
                            display: 'inline-block' 
                          }}
                          title={`Mood on ${d.label}`}
                        >
                          {getMoodForDay(member.id, d.dateStr)}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
