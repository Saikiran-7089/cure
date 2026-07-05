import React, { useState, useRef } from 'react';
import type { Task, User, TaskCategory, TaskReaction } from '../types';
import { db } from '../db';
import { CheckSquare, Square, Plus, Image as ImageIcon, Heart, MessageSquare, X, Trash } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ChecklistProps {
  currentUser: User;
  allUsers: User[];
  tasks: Task[];
  onRefresh: () => void;
}

export const Checklist: React.FC<ChecklistProps> = ({
  currentUser,
  allUsers,
  tasks,
  onRefresh
}) => {
  // Add task state
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('chore');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [isReminderTask, setIsReminderTask] = useState(false);
  const [intervalMinutes, setIntervalMinutes] = useState<number>(120);

  // Proof Modal state
  const [completingTask, setCompletingTask] = useState<Task | null>(null);
  const [proofText, setProofText] = useState('');
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter tasks for current group
  const groupTasks = tasks.filter(t => t.groupId === currentUser.groupId);
  const pendingTasks = groupTasks.filter(t => !t.completed);
  const completedTasks = groupTasks.filter(t => t.completed);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !currentUser.groupId) return;

    const newTask: Task = {
      id: `task-${Date.now()}`,
      title,
      description,
      groupId: currentUser.groupId,
      assignedTo: assignedTo || null,
      createdBy: currentUser.id,
      completed: false,
      completedAt: null,
      completedBy: null,
      proofText: null,
      proofPhoto: null,
      reactions: [],
      category,
      isStreakHabit: category === 'habit',
      intervalMinutes: isReminderTask ? intervalMinutes : null,
      lastNotifiedAt: null
    };

    db.setTasks([...tasks, newTask]);
    
    // Reset form
    setTitle('');
    setDescription('');
    setCategory('chore');
    setAssignedTo('');
    setIsReminderTask(false);
    setShowAddForm(false);
    onRefresh();
  };

  const handleDeleteTask = (taskId: string) => {
    const updated = tasks.filter(t => t.id !== taskId);
    db.setTasks(updated);
    onRefresh();
  };

  // Trigger Proof Modal
  const startCompletion = (task: Task) => {
    setCompletingTask(task);
    setProofText('');
    setPhotoBase64(null);
  };

  // Convert uploaded image to Base64
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Limit file size to ~1.5MB for base64 storage limits
    if (file.size > 1.5 * 1024 * 1024) {
      alert('Photo is too large! Please choose an image smaller than 1.5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Submit Proof
  const submitCompletion = () => {
    if (!completingTask || !proofText) {
      alert('Please fill in the proof text.');
      return;
    }

    const updatedTasks = tasks.map(t => {
      if (t.id === completingTask.id) {
        return {
          ...t,
          completed: true,
          completedAt: new Date().toISOString(),
          completedBy: currentUser.id,
          proofText,
          proofPhoto: photoBase64
        };
      }
      return t;
    });

    db.setTasks(updatedTasks);

    // Create Notification
    const notifs = db.getNotifications();
    const newNotif = {
      id: `notif-${Date.now()}`,
      groupId: currentUser.groupId!,
      message: `${currentUser.avatar} ${currentUser.username} completed "${completingTask.title}"! "${proofText}"`,
      timestamp: new Date().toISOString(),
      readBy: []
    };
    db.setNotifications([newNotif, ...notifs]);

    // Handle user streaks increment if habit
    if (completingTask.isStreakHabit) {
      const users = db.getUsers();
      const updatedUsers = users.map(u => {
        if (u.id === currentUser.id) {
          const todayStr = new Date().toISOString().split('T')[0];
          let count = u.streakCount;
          if (u.streakLastUpdated !== todayStr) {
            count += 1;
          }
          return {
            ...u,
            streakCount: count,
            streakLastUpdated: todayStr
          };
        }
        return u;
      });
      db.setUsers(updatedUsers);
    }

    // Explode Confetti!
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#d07b61', '#fceade', '#7d9d7b', '#7093b1']
    });

    setCompletingTask(null);
    onRefresh();
  };

  // Toggle Reactions
  const handleReaction = (task: Task, emoji: string) => {
    const updatedTasks = tasks.map(t => {
      if (t.id === task.id) {
        const hasReacted = t.reactions.some(r => r.byUserId === currentUser.id && r.emoji === emoji);
        let updatedReactions: TaskReaction[];
        if (hasReacted) {
          updatedReactions = t.reactions.filter(r => !(r.byUserId === currentUser.id && r.emoji === emoji));
        } else {
          updatedReactions = [...t.reactions, {
            emoji,
            byUserId: currentUser.id,
            byUsername: currentUser.username
          }];
        }
        return { ...t, reactions: updatedReactions };
      }
      return t;
    });

    db.setTasks(updatedTasks);
    onRefresh();
  };

  const getCategoryEmoji = (cat: TaskCategory) => {
    switch (cat) {
      case 'chore': return '🧹';
      case 'study': return '📚';
      case 'health': return '💧';
      case 'shopping': return '🛒';
      case 'habit': return '🧘';
      default: return '📋';
    }
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Title */}
      <div style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          Today's loop <Heart size={20} style={{ color: 'var(--color-primary)', fill: 'var(--color-primary)' }} />
        </h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
          No guilt here, just gentle nudges.
        </p>
      </div>

      {/* Add Task Toggle */}
      {!showAddForm ? (
        <button 
          onClick={() => setShowAddForm(true)} 
          className="btn btn-primary"
          style={{ width: '100%', marginBottom: '1.5rem' }}
        >
          <Plus size={18} /> Add checklist item
        </button>
      ) : (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3>Create a new task</h3>
            <button className="btn-text" style={{ textDecoration: 'none' }} onClick={() => setShowAddForm(false)}>
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleAddTask}>
            <div className="input-group">
              <label>Task Title</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g. Drink water, Sweep kitchen floor..." 
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                required 
              />
            </div>
            <div className="input-group">
              <label>Description</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Details or guidelines..." 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
              />
            </div>
            
            <div style={{ display: 'flex', gap: '1rem' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label>Category</label>
                <select 
                  className="input-field" 
                  value={category} 
                  onChange={e => setCategory(e.target.value as TaskCategory)}
                >
                  <option value="chore">Sweep/Chore 🧹</option>
                  <option value="study">Study/Homework 📚</option>
                  <option value="health">Health/Water 💧</option>
                  <option value="shopping">Store/Restock 🛒</option>
                  <option value="habit">Habit/Streak 🧘</option>
                  <option value="other">Other 📋</option>
                </select>
              </div>

              <div className="input-group" style={{ flex: 1 }}>
                <label>Assignee</label>
                <select 
                  className="input-field" 
                  value={assignedTo} 
                  onChange={e => setAssignedTo(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {allUsers.filter(u => u.groupId === currentUser.groupId).map(u => (
                    <option key={u.id} value={u.id}>{u.avatar} {u.username}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between', 
              backgroundColor: 'var(--bg-beige)', 
              padding: '0.75rem 1rem', 
              borderRadius: '12px',
              marginBottom: '1.25rem' 
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Basic Reminder Trigger</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Send alert notification periodically</div>
              </div>
              <label className="switch">
                <input 
                  type="checkbox" 
                  checked={isReminderTask} 
                  onChange={e => setIsReminderTask(e.target.checked)} 
                />
                <span className="slider"></span>
              </label>
            </div>

            {isReminderTask && (
              <div className="input-group">
                <label>Reminder Interval (Minutes)</label>
                <select 
                  className="input-field" 
                  value={intervalMinutes} 
                  onChange={e => setIntervalMinutes(Number(e.target.value))}
                >
                  <option value="30">Every 30 minutes</option>
                  <option value="60">Every 1 hour</option>
                  <option value="120">Every 2 hours</option>
                  <option value="180">Every 3 hours</option>
                  <option value="360">Every 6 hours</option>
                </select>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowAddForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
                Save Task
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Task List Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Pending Section */}
        <div>
          <h3 style={{ fontSize: '1rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            To Do ({pendingTasks.length})
          </h3>
          {pendingTasks.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
              🎉 All loop tasks completed! Take a break.
            </div>
          ) : (
            pendingTasks.map(task => {
              const assignedUser = allUsers.find(u => u.id === task.assignedTo);
              return (
                <div key={task.id} className="card" style={{ display: 'flex', flexDirection: 'column', padding: '1rem', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <button 
                        onClick={() => startCompletion(task)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}
                      >
                        <Square size={22} style={{ color: 'var(--color-primary)' }} />
                      </button>
                      <div>
                        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>{getCategoryEmoji(task.category)}</span>
                          <span>{task.title}</span>
                        </div>
                        {task.description && (
                          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                            {task.description}
                          </p>
                        )}
                        {task.intervalMinutes && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)', backgroundColor: 'var(--color-primary-light)', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', marginTop: '4px' }}>
                            🔔 Reminds every {task.intervalMinutes} mins
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {assignedUser && (
                        <span 
                          style={{ fontSize: '1.25rem', backgroundColor: 'var(--bg-beige)', padding: '4px', borderRadius: '8px' }} 
                          title={`Assigned to ${assignedUser.username}`}
                        >
                          {assignedUser.avatar}
                        </span>
                      )}
                      <button 
                        onClick={() => handleDeleteTask(task.id)}
                        style={{ background: 'none', border: 'none', color: 'var(--color-red)', cursor: 'pointer', opacity: 0.6 }}
                        title="Delete task"
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Completed Section */}
        <div>
          <h3 style={{ fontSize: '1rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Completed Loop Tasks ({completedTasks.length})
          </h3>
          {completedTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
              No tasks completed yet today.
            </div>
          ) : (
            completedTasks.map(task => {
              const completer = allUsers.find(u => u.id === task.completedBy);
              return (
                <div key={task.id} className="card" style={{ display: 'flex', flexDirection: 'column', padding: '1rem', gap: '8px', opacity: 0.9 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <CheckSquare size={20} style={{ color: 'var(--color-green)' }} />
                      <span style={{ textDecoration: 'line-through', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                        {task.title}
                      </span>
                    </div>
                    {completer && (
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        Done by {completer.avatar} {completer.username}
                      </span>
                    )}
                  </div>

                  {/* Proof Details */}
                  <div style={{ 
                    backgroundColor: 'var(--bg-beige)', 
                    borderRadius: '12px', 
                    padding: '8px 12px', 
                    fontSize: '0.85rem',
                    border: '1px solid var(--color-border)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', color: 'var(--color-text)' }}>
                      <MessageSquare size={14} style={{ marginTop: '2px', color: 'var(--color-primary)' }} />
                      <p><strong>Proof note:</strong> {task.proofText}</p>
                    </div>

                    {/* Photo proof display */}
                    {task.proofPhoto && (
                      <div style={{ marginTop: '8px' }}>
                        <img 
                          src={task.proofPhoto} 
                          alt="Proof of completion" 
                          style={{ maxWidth: '100%', maxHeight: '180px', borderRadius: '8px', objectFit: 'cover', display: 'block', border: '1px solid var(--color-border)' }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Reactions Bar */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {[
                        { emoji: '❤️', label: 'love' },
                        { emoji: '👍', label: 'thumbs' },
                        { emoji: '🎉', label: 'party' },
                        { emoji: '💪', label: 'muscle' },
                        { emoji: '🌟', label: 'star' }
                      ].map(r => {
                        const count = task.reactions.filter(x => x.emoji === r.emoji).length;
                        const hasReacted = task.reactions.some(x => x.byUserId === currentUser.id && x.emoji === r.emoji);
                        return (
                          <button
                            key={r.emoji}
                            onClick={() => handleReaction(task, r.emoji)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '20px',
                              border: '1px solid',
                              borderColor: hasReacted ? 'var(--color-primary)' : 'var(--color-border)',
                              backgroundColor: hasReacted ? 'var(--color-primary-light)' : '#ffffff',
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '2px'
                            }}
                            title={`${r.label} reaction`}
                          >
                            <span>{r.emoji}</span>
                            {count > 0 && <span style={{ fontWeight: 700 }}>{count}</span>}
                          </button>
                        );
                      })}
                    </div>
                    
                    <button 
                      onClick={() => handleDeleteTask(task.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--color-red)', cursor: 'pointer', opacity: 0.6 }}
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>

      {/* Proof Submission Modal */}
      {completingTask && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckSquare size={20} style={{ color: 'var(--color-primary)' }} />
              Submit Completion Proof
            </h3>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              Show the loop you did it! Provide a short explanation note and an optional photo proof.
            </p>

            <div className="input-group">
              <label>Completion Note (Required)</label>
              <textarea 
                rows={3} 
                className="input-field" 
                style={{ resize: 'none' }}
                placeholder="e.g. Swapped the trash bag, finished my studies, drank my water..."
                value={proofText}
                onChange={e => setProofText(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label>Photo Proof (Optional)</label>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => fileInputRef.current?.click()}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <ImageIcon size={18} /> Upload Image
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                style={{ display: 'none' }} 
                accept="image/*"
                onChange={handlePhotoUpload}
              />
            </div>

            {/* Photo Preview */}
            {photoBase64 && (
              <div style={{ marginBottom: '1.25rem', textAlign: 'center' }}>
                <img 
                  src={photoBase64} 
                  alt="Proof preview" 
                  style={{ maxWidth: '100%', maxHeight: '180px', borderRadius: '12px', border: '1px solid var(--color-border)', objectFit: 'cover' }}
                />
                <button 
                  className="btn-text" 
                  style={{ color: 'var(--color-red)', textDecoration: 'none', display: 'block', margin: '4px auto' }}
                  onClick={() => setPhotoBase64(null)}
                >
                  Remove photo
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setCompletingTask(null)}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                style={{ flex: 2 }} 
                onClick={submitCompletion}
                disabled={!proofText}
              >
                Submit Proof 🎉
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
