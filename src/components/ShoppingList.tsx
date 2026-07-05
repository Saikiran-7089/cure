import React, { useState } from 'react';
import type { ShoppingItem, User } from '../types';
import { db } from '../db';
import { Plus, Square, CheckSquare, Trash, ShoppingCart } from 'lucide-react';

interface ShoppingListProps {
  currentUser: User;
  allUsers: User[];
  shoppingItems: ShoppingItem[];
  onRefresh: () => void;
}

export const ShoppingList: React.FC<ShoppingListProps> = ({
  currentUser,
  allUsers,
  shoppingItems,
  onRefresh
}) => {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState('Grocery');

  // Filter items for current group
  const groupItems = shoppingItems.filter(item => item.groupId === currentUser.groupId);
  const pendingItems = groupItems.filter(item => !item.completed);
  const completedItems = groupItems.filter(item => item.completed);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !currentUser.groupId) return;

    const newItem: ShoppingItem = {
      id: `shop-${Date.now()}`,
      groupId: currentUser.groupId,
      name,
      quantity: quantity || '1',
      category,
      addedBy: currentUser.id,
      checkedOffBy: null,
      completed: false,
      completedAt: null
    };

    db.setShopping([...shoppingItems, newItem]);
    
    // Reset form
    setName('');
    setQuantity('');
    setCategory('Grocery');
    onRefresh();
  };

  const handleToggleItem = (item: ShoppingItem) => {
    const updated = shoppingItems.map(i => {
      if (i.id === item.id) {
        const isCompleting = !i.completed;
        return {
          ...i,
          completed: isCompleting,
          completedAt: isCompleting ? new Date().toISOString() : null,
          checkedOffBy: isCompleting ? currentUser.id : null
        };
      }
      return i;
    });

    db.setShopping(updated);

    // Write a notification when checked off
    if (!item.completed && currentUser.groupId) {
      const notifs = db.getNotifications();
      const newNotif = {
        id: `notif-${Date.now()}`,
        groupId: currentUser.groupId,
        message: `${currentUser.avatar} ${currentUser.username} completed shopping item: "${item.name} (${item.quantity})"`,
        timestamp: new Date().toISOString(),
        readBy: []
      };
      db.setNotifications([newNotif, ...notifs]);
    }

    onRefresh();
  };

  const handleDeleteItem = (itemId: string) => {
    const updated = shoppingItems.filter(i => i.id !== itemId);
    db.setShopping(updated);
    onRefresh();
  };

  const getUserDetails = (userId: string) => {
    return allUsers.find(u => u.id === userId);
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Title */}
      <div style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          Shopping list <ShoppingCart size={22} style={{ color: 'var(--color-primary)' }} />
        </h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>
          Collaborate on groceries and supplies together.
        </p>
      </div>

      {/* Add Item Form */}
      <div className="card">
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Add shopping item</h3>
        <form onSubmit={handleAddItem} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Organic Bananas 🍌"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              style={{ flex: 2 }}
            />
            <input
              type="text"
              className="input-field"
              placeholder="Quantity (e.g. 1 bunch)"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <select
              className="input-field"
              value={category}
              onChange={e => setCategory(e.target.value)}
              style={{ flex: 2 }}
            >
              <option value="Grocery">Grocery 🍉</option>
              <option value="Household">Household 🧼</option>
              <option value="Electronics">Electronics 🔋</option>
              <option value="Other">Other 📦</option>
            </select>
            <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '0.5rem' }}>
              <Plus size={16} /> Add
            </button>
          </div>
        </form>
      </div>

      {/* Shopping items lists */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Pending Items */}
        <div>
          <h3 style={{ fontSize: '1rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Need to Buy ({pendingItems.length})
          </h3>
          {pendingItems.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
              👜 No items needed! The pantry looks stocked.
            </div>
          ) : (
            pendingItems.map(item => {
              const creator = getUserDetails(item.addedBy);
              return (
                <div key={item.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', margin: '0.5rem 0' }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button
                      onClick={() => handleToggleItem(item)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      <Square size={20} style={{ color: 'var(--color-primary)' }} />
                    </button>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{item.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                        <span>Qty: <strong>{item.quantity}</strong></span>
                        <span>•</span>
                        <span style={{ fontSize: '0.75rem', backgroundColor: 'var(--color-primary-light)', padding: '1px 6px', borderRadius: '4px', color: 'var(--color-primary)', fontWeight: 600 }}>
                          {item.category}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {creator && (
                      <span 
                        style={{ fontSize: '1.1rem', backgroundColor: 'var(--bg-beige)', padding: '2px 4px', borderRadius: '4px' }} 
                        title={`Added by ${creator.username}`}
                      >
                        {creator.avatar}
                      </span>
                    )}
                    <button
                      onClick={() => handleDeleteItem(item.id)}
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

        {/* Completed Items */}
        <div>
          <h3 style={{ fontSize: '1rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Bought Recently ({completedItems.length})
          </h3>
          {completedItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
              No items bought yet.
            </div>
          ) : (
            completedItems.map(item => {
              const buyer = item.checkedOffBy ? getUserDetails(item.checkedOffBy) : null;
              return (
                <div key={item.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', margin: '0.5rem 0', opacity: 0.75 }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button
                      onClick={() => handleToggleItem(item)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      <CheckSquare size={20} style={{ color: 'var(--color-green)' }} />
                    </button>
                    <div>
                      <div style={{ textDecoration: 'line-through', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                        {item.name} <span style={{ fontSize: '0.85rem' }}>({item.quantity})</span>
                      </div>
                      {buyer && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                          Bought by {buyer.avatar} {buyer.username}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--color-red)', cursor: 'pointer', opacity: 0.6 }}
                  >
                    <Trash size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
};
