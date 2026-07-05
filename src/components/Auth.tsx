import React, { useState } from 'react';
import type { User, UserRole, Group } from '../types';
import { db } from '../db';
import { Heart, Users, Key, LogIn, ArrowRight } from 'lucide-react';

interface AuthProps {
  onLoginSuccess: (user: User) => void;
  onRefresh: () => void;
}

export const Auth: React.FC<AuthProps> = ({ onLoginSuccess, onRefresh }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Parent');
  const [error, setError] = useState('');
  
  // Group Step States
  const [registeredUser, setRegisteredUser] = useState<User | null>(null);
  const [groupAction, setGroupAction] = useState<'create' | 'join' | null>(null);
  const [groupName, setGroupName] = useState('');
  const [inviteCodeInput, setInviteCodeInput] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    const users = db.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      setError('Account not found. Please sign up first.');
      return;
    }

    // Since it's a demo, we bypass exact password checking but mock it
    db.setCurrentUserId(user.id);
    onLoginSuccess(user);
    onRefresh();
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username || !email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    const users = db.getUsers();
    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      setError('Email already registered.');
      return;
    }

    const avatars = {
      Parent: '👩‍🦰',
      Student: '👦',
      Roommate: '🧔'
    };

    const newUser: User = {
      id: `user-${Date.now()}`,
      username,
      email,
      role,
      avatar: avatars[role],
      groupId: null,
      mood: '😊',
      moodNote: 'Just joined!',
      moodUpdatedAt: new Date().toISOString(),
      streakCount: 0,
      streakLastUpdated: null
    };

    const updatedUsers = [...users, newUser];
    db.setUsers(updatedUsers);
    setRegisteredUser(newUser);
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName || !registeredUser) return;

    // Generate random 6 character invite code
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newGroupId = `group-${Date.now()}`;
    const newGroup: Group = {
      id: newGroupId,
      name: groupName,
      inviteCode,
      memberIds: [registeredUser.id]
    };

    // Save group
    const groups = db.getGroups();
    db.setGroups([...groups, newGroup]);

    // Update user's group
    const users = db.getUsers();
    const updatedUsers = users.map(u => 
      u.id === registeredUser.id ? { ...u, groupId: newGroupId } : u
    );
    db.setUsers(updatedUsers);

    const completeUser = { ...registeredUser, groupId: newGroupId };
    db.setCurrentUserId(completeUser.id);
    onLoginSuccess(completeUser);
    onRefresh();
  };

  const handleJoinGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput || !registeredUser) return;

    const groups = db.getGroups();
    const groupIndex = groups.findIndex(g => g.inviteCode.toUpperCase() === inviteCodeInput.toUpperCase());

    if (groupIndex === -1) {
      setError('Invalid invite code. Try using "0F0KTM" or check with your group leader.');
      return;
    }

    const targetGroup = groups[groupIndex];
    if (!targetGroup.memberIds.includes(registeredUser.id)) {
      targetGroup.memberIds.push(registeredUser.id);
    }
    db.setGroups(groups);

    // Update user
    const users = db.getUsers();
    const updatedUsers = users.map(u => 
      u.id === registeredUser.id ? { ...u, groupId: targetGroup.id } : u
    );
    db.setUsers(updatedUsers);

    const completeUser = { ...registeredUser, groupId: targetGroup.id };
    db.setCurrentUserId(completeUser.id);
    onLoginSuccess(completeUser);
    onRefresh();
  };

  const handleSkipGroup = () => {
    if (!registeredUser) return;
    db.setCurrentUserId(registeredUser.id);
    onLoginSuccess(registeredUser);
    onRefresh();
  };

  // Step 2: Loop setup flow
  if (registeredUser) {
    return (
      <div className="auth-card">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
          <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '1rem', borderRadius: '50%' }}>
            <Users size={36} style={{ color: 'var(--color-primary)' }} />
          </div>
        </div>
        
        <h2 style={{ marginBottom: '0.5rem' }}>Find your Loop</h2>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
          To collaborate on checklists, streaks, and updates, create a family/group loop or join an existing one.
        </p>

        {error && (
          <div style={{ color: 'var(--color-red)', fontSize: '0.9rem', marginBottom: '1rem', backgroundColor: 'var(--color-red-light)', padding: '8px', borderRadius: '8px' }}>
            {error}
          </div>
        )}

        {!groupAction ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <button className="btn btn-primary" onClick={() => setGroupAction('create')}>
              Create a new Loop <ArrowRight size={18} />
            </button>
            <button className="btn btn-secondary" onClick={() => setGroupAction('join')}>
              Join an existing Loop <Key size={18} />
            </button>
            <button className="btn-text" style={{ marginTop: '0.5rem' }} onClick={handleSkipGroup}>
              Skip for now, I'll join later
            </button>
          </div>
        ) : groupAction === 'create' ? (
          <form onSubmit={handleCreateGroup}>
            <div className="input-group">
              <label>Loop/Family Name</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g. The Smiths, Cozy Dorm Room" 
                value={groupName}
                onChange={e => setGroupName(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setGroupAction(null)}>
                Back
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
                Create Loop
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleJoinGroup}>
            <div className="input-group">
              <label>Enter Invite Code</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g. 0F0KTM" 
                value={inviteCodeInput}
                onChange={e => setInviteCodeInput(e.target.value)}
                required
              />
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textAlign: 'left', marginBottom: '1rem' }}>
              💡 Tip: Try using code <strong>0F0KTM</strong> to join the default seeded family group!
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setGroupAction(null)}>
                Back
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
                Join Loop
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  // Step 1: Login / Sign up view
  return (
    <div className="auth-card">
      
      {/* CareLoop Logo */}
      <div className="auth-logo">
        CareLoop <Heart size={20} style={{ fill: 'currentColor' }} />
      </div>

      {/* Welcome Title */}
      <h2 style={{ marginBottom: '1.5rem', fontWeight: 700, fontSize: '1.5rem' }}>
        {isSignUp ? 'Create Account' : 'Welcome Back'}
      </h2>

      {error && (
        <div style={{ color: 'var(--color-red)', fontSize: '0.9rem', marginBottom: '1rem', backgroundColor: 'var(--color-red-light)', padding: '8px', borderRadius: '8px' }}>
          {error}
        </div>
      )}

      {isSignUp ? (
        <form onSubmit={handleSignUpSubmit}>
          <div className="input-group">
            <label>Name</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="e.g. tasbi" 
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </div>
          
          <div className="input-group">
            <label>Email</label>
            <input 
              type="email" 
              className="input-field" 
              placeholder="e.g. tasbi@gmail.com" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>My Role</label>
            <select 
              className="input-field" 
              value={role}
              onChange={e => setRole(e.target.value as UserRole)}
            >
              <option value="Parent">Parent (Oversight & Nudges)</option>
              <option value="Student">Student (Checklist & Habits)</option>
              <option value="Roommate">Roommate (Chores & Shopping)</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
            Create account <Heart size={16} style={{ fill: 'currentColor' }} />
          </button>
        </form>
      ) : (
        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label>Email Address</label>
            <input 
              type="email" 
              className="input-field" 
              placeholder="e.g. tasbi@gmail.com" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem', textAlign: 'left' }}>
            💡 Tip: Login with <strong>tasbi@gmail.com</strong> (Password: any) to load default details!
          </p>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Log in <LogIn size={16} />
          </button>

          <div style={{ marginTop: '1rem', marginBottom: '1rem' }}>
            <button 
              type="button" 
              className="btn-text" 
              style={{ fontSize: '0.85rem', textDecoration: 'none' }}
              onClick={() => alert('Password recovery is not configured for this demo loop. Please check your localStorage data or register a new account.')}
            >
              Forgot Password?
            </button>
          </div>
        </form>
      )}

      <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.9rem', borderTop: '1px solid var(--color-border)', paddingTop: '1.25rem' }}>
        {isSignUp ? (
          <span>
            Already have an account?{' '}
            <button className="btn-text" onClick={() => setIsSignUp(false)}>
              Log in
            </button>
          </span>
        ) : (
          <span>
            Don't have an account?{' '}
            <button className="btn-text" onClick={() => setIsSignUp(true)}>
              Sign up
            </button>
          </span>
        )}
      </div>

    </div>
  );
};
