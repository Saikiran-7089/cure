import React from 'react';
import type { User } from '../types';
import { db, seedDatabase } from '../db';
import { RefreshCw, UserCheck, Trash2 } from 'lucide-react';

interface DemoBarProps {
  currentUser: User | null;
  allUsers: User[];
  onUserChange: (userId: string) => void;
  onRefresh: () => void;
}

export const DemoBar: React.FC<DemoBarProps> = ({
  currentUser,
  allUsers,
  onUserChange,
  onRefresh
}) => {
  const handleUserChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onUserChange(e.target.value);
  };

  const handleSeed = () => {
    seedDatabase(true);
    onRefresh();
  };

  const handleReset = () => {
    db.clearAll();
    onRefresh();
  };

  return (
    <div className="demo-bar">
      <span className="demo-title">🛠️ Demo Panel</span>
      
      {allUsers.length > 0 && currentUser && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <UserCheck size={14} style={{ color: '#d07b61' }} />
          <select 
            className="demo-select" 
            value={currentUser.id} 
            onChange={handleUserChange}
          >
            {allUsers.map(u => (
              <option key={u.id} value={u.id}>
                {u.avatar} {u.username} ({u.role})
              </option>
            ))}
          </select>
        </div>
      )}

      <button className="demo-btn" onClick={handleSeed} title="Repopulate sample data">
        <RefreshCw size={12} style={{ display: 'inline', marginRight: '2px' }} /> Seed
      </button>

      <button className="demo-btn" onClick={handleReset} style={{ backgroundColor: 'rgba(201, 107, 107, 0.4)' }} title="Clear localStorage data">
        <Trash2 size={12} style={{ display: 'inline', marginRight: '2px' }} /> Clear
      </button>
    </div>
  );
};
