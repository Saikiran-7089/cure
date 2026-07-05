import React, { useState } from 'react';
import type { User, Task } from '../types';
import { db } from '../db';
import { Flame, Plus, Check, Award, Calendar } from 'lucide-react';
import confetti from 'canvas-confetti';

interface StreaksProps {
  currentUser: User;
  allUsers: User[];
  tasks: Task[];
  onRefresh: () => void;
}

export const Streaks: React.FC<StreaksProps> = ({
  currentUser,
  allUsers,
  tasks,
  onRefresh
}) => {
  const [habitName, setHabitName] = useState('');
  const [description, setDescription] = useState('');

  // Filter tasks that are streaks/habits in the active group
  const groupHabits = tasks.filter(t => t.groupId === currentUser.groupId && t.isStreakHabit);

  // Group members
  const members = allUsers.filter(u => u.groupId === currentUser.groupId);

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitName || !currentUser.groupId) return;

    const newHabit: Task = {
      id: `task-habit-${Date.now()}`,
      title: habitName,
      description: description || 'Consistency check-in.',
      groupId: currentUser.groupId,
      assignedTo: currentUser.id, // assigned to creator by default
      createdBy: currentUser.id,
      completed: false,
      completedAt: null,
      completedBy: null,
      proofText: null,
      proofPhoto: null,
      reactions: [],
      category: 'habit',
      isStreakHabit: true,
      intervalMinutes: null,
      lastNotifiedAt: null
    };

    db.setTasks([...tasks, newHabit]);
    setHabitName('');
    setDescription('');
    onRefresh();
  };

  const handleLogHabit = (habit: Task) => {
    // Complete the habit task
    const todayStr = new Date().toISOString().split('T')[0];

    const updatedTasks = tasks.map(t => {
      if (t.id === habit.id) {
        return {
          ...t,
          completed: true,
          completedAt: new Date().toISOString(),
          completedBy: currentUser.id,
          proofText: 'Streak habit checked in!'
        };
      }
      return t;
    });
    db.setTasks(updatedTasks);

    // Update active user's streak
    const updatedUsers = db.getUsers().map(u => {
      if (u.id === currentUser.id) {
        let currentStreak = u.streakCount;
        if (u.streakLastUpdated !== todayStr) {
          currentStreak += 1;
        }
        return {
          ...u,
          streakCount: currentStreak,
          streakLastUpdated: todayStr
        };
      }
      return u;
    });
    db.setUsers(updatedUsers);

    // Trigger confetti
    confetti({
      particleCount: 80,
      spread: 60,
      colors: ['#ffe066', '#f76707', '#ff922b', '#d07b61']
    });

    onRefresh();
  };

  const handleResetStreak = () => {
    const updatedUsers = db.getUsers().map(u => {
      if (u.id === currentUser.id) {
        return {
          ...u,
          streakCount: 0,
          streakLastUpdated: null
        };
      }
      return u;
    });
    db.setUsers(updatedUsers);
    onRefresh();
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Title */}
      <div style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          Consistency Streaks <Flame size={24} style={{ color: '#f76707', fill: '#f76707' }} />
        </h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
          Build healthy habits together with your family group.
        </p>
      </div>

      {/* Streak Counter Card */}
      <div className="card" style={{ 
        background: 'linear-gradient(135deg, #fff9db 0%, #fff3bf 100%)', 
        border: '1px solid #ffe066',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1.5rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ 
            backgroundColor: '#ffe066', 
            padding: '1rem', 
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 10px rgba(255, 224, 102, 0.4)'
          }}>
            <Flame size={32} style={{ color: '#f76707', fill: '#f76707', animation: 'pulse 1.5s infinite' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', textTransform: 'uppercase', fontWeight: 700, color: '#868e96' }}>
              Your Active Streak
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#f76707', display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '2px' }}>
              <span>{currentUser.streakCount}</span>
              <span style={{ fontSize: '1rem', fontWeight: 600, color: '#495057' }}>days</span>
            </div>
          </div>
        </div>

        <button 
          onClick={handleResetStreak}
          className="btn btn-secondary"
          style={{ padding: '4px 8px', fontSize: '0.75rem', backgroundColor: 'transparent', borderColor: '#ffe066', color: '#f76707' }}
        >
          Reset Streak
        </button>
      </div>

      {/* Add Streak Habit Form */}
      <div className="card">
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Add a Habit Streak Tracker</h3>
        <form onSubmit={handleAddHabit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Drink 3L of Water 💧, Study biology review 📚"
              value={habitName}
              onChange={e => setHabitName(e.target.value)}
              required
            />
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <input
              type="text"
              className="input-field"
              placeholder="Description/Guideline (e.g. stretch after lunch)"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            <Plus size={16} /> Create Habit Streak
          </button>
        </form>
      </div>

      {/* Leaderboard Card */}
      <div className="card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '1rem' }}>
          <Award size={18} style={{ color: 'var(--color-primary)' }} />
          Loop Streaks Leaderboard
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {members.sort((a, b) => b.streakCount - a.streakCount).map((m, index) => (
            <div key={m.id} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.75rem 1rem',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              backgroundColor: m.id === currentUser.id ? 'var(--color-primary-light)' : '#ffffff'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', width: '20px', color: 'var(--color-text-muted)' }}>
                  #{index + 1}
                </span>
                <span style={{ fontSize: '1.5rem' }}>{m.avatar}</span>
                <div>
                  <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{m.username}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>
                    {m.role}
                  </span>
                </div>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: '#f76707' }}>
                <Flame size={16} style={{ fill: 'currentColor' }} />
                <span>{m.streakCount} days</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Habit checklists */}
      <div className="card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '1rem' }}>
          <Calendar size={18} style={{ color: 'var(--color-primary)' }} />
          Log Your Habits Today
        </h3>

        {groupHabits.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.9rem', fontStyle: 'italic', padding: '1rem' }}>
            No streak habits created yet in this group. Add one above!
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {groupHabits.map(habit => {
              return (
                <div key={habit.id} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '1rem',
                  border: '1px solid var(--color-border)',
                  borderRadius: '12px',
                  backgroundColor: habit.completed ? '#f8f9fa' : '#ffffff'
                }}>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, textDecoration: habit.completed ? 'line-through' : 'none', color: habit.completed ? 'var(--color-text-muted)' : 'var(--color-text)' }}>
                      {habit.title}
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                      {habit.description}
                    </p>
                  </div>

                  <div>
                    {habit.completed ? (
                      <span style={{ 
                        fontSize: '0.8rem', 
                        fontWeight: 700, 
                        color: 'var(--color-green)',
                        backgroundColor: 'var(--color-green-light)',
                        padding: '4px 8px',
                        borderRadius: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <Check size={12} /> Logged
                      </span>
                    ) : (
                      <button 
                        onClick={() => handleLogHabit(habit)}
                        className="btn btn-primary"
                        style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', borderRadius: '12px' }}
                      >
                        Log Today
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
