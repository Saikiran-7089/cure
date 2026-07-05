import type { User, Group, Task, ShoppingItem, MoodLog, AppNotification } from './types';

// Storage Keys
const KEYS = {
  USERS: 'careloop_users',
  GROUPS: 'careloop_groups',
  TASKS: 'careloop_tasks',
  SHOPPING: 'careloop_shopping',
  MOODS: 'careloop_mood_logs',
  NOTIFICATIONS: 'careloop_notifications',
  CURRENT_USER_ID: 'careloop_current_user_id',
};

// Generic Helpers
const getStorageItem = <T>(key: string, defaultValue: T): T => {
  const data = localStorage.getItem(key);
  if (!data) return defaultValue;
  try {
    return JSON.parse(data) as T;
  } catch {
    return defaultValue;
  }
};

const setStorageItem = <T>(key: string, value: T): void => {
  localStorage.setItem(key, JSON.stringify(value));
};

// API Functions
export const db = {
  getUsers: (): User[] => getStorageItem<User[]>(KEYS.USERS, []),
  setUsers: (users: User[]): void => setStorageItem(KEYS.USERS, users),
  
  getGroups: (): Group[] => getStorageItem<Group[]>(KEYS.GROUPS, []),
  setGroups: (groups: Group[]): void => setStorageItem(KEYS.GROUPS, groups),
  
  getTasks: (): Task[] => getStorageItem<Task[]>(KEYS.TASKS, []),
  setTasks: (tasks: Task[]): void => setStorageItem(KEYS.TASKS, tasks),
  
  getShopping: (): ShoppingItem[] => getStorageItem<ShoppingItem[]>(KEYS.SHOPPING, []),
  setShopping: (items: ShoppingItem[]): void => setStorageItem(KEYS.SHOPPING, items),
  
  getMoods: (): MoodLog[] => getStorageItem<MoodLog[]>(KEYS.MOODS, []),
  setMoods: (moods: MoodLog[]): void => setStorageItem(KEYS.MOODS, moods),
  
  getNotifications: (): AppNotification[] => getStorageItem<AppNotification[]>(KEYS.NOTIFICATIONS, []),
  setNotifications: (notifs: AppNotification[]): void => setStorageItem(KEYS.NOTIFICATIONS, notifs),
  
  getCurrentUserId: (): string | null => localStorage.getItem(KEYS.CURRENT_USER_ID),
  setCurrentUserId: (id: string | null): void => {
    if (id) localStorage.setItem(KEYS.CURRENT_USER_ID, id);
    else localStorage.removeItem(KEYS.CURRENT_USER_ID);
  },

  clearAll: (): void => {
    Object.values(KEYS).forEach(key => localStorage.removeItem(key));
  }
};

// Seed Data
export const seedDatabase = (force = false) => {
  if (!force && db.getUsers().length > 0) return;

  db.clearAll();

  // Create Users
  const seedUsers: User[] = [
    {
      id: 'user-tasbi',
      username: 'tasbi',
      email: 'tasbi@gmail.com',
      role: 'Parent',
      avatar: '👩‍🦰',
      groupId: 'group-tafam',
      mood: '😊',
      moodNote: 'Feeling accomplished and positive!',
      moodUpdatedAt: new Date().toISOString(),
      streakCount: 4,
      streakLastUpdated: new Date().toISOString().split('T')[0]
    },
    {
      id: 'user-alex',
      username: 'alex',
      email: 'alex@gmail.com',
      role: 'Student',
      avatar: '👦',
      groupId: 'group-tafam',
      mood: '🧠',
      moodNote: 'Focused on final study prep.',
      moodUpdatedAt: new Date().toISOString(),
      streakCount: 7,
      streakLastUpdated: new Date().toISOString().split('T')[0]
    },
    {
      id: 'user-sam',
      username: 'sam',
      email: 'sam@gmail.com',
      role: 'Roommate',
      avatar: '🧔',
      groupId: 'group-tafam',
      mood: '😴',
      moodNote: 'Tired but getting chores done.',
      moodUpdatedAt: new Date().toISOString(),
      streakCount: 2,
      streakLastUpdated: new Date().toISOString().split('T')[0]
    }
  ];

  // Create Loop Group
  const seedGroup: Group = {
    id: 'group-tafam',
    name: 'tafam',
    inviteCode: '0F0KTM',
    memberIds: ['user-tasbi', 'user-alex', 'user-sam']
  };

  // Create Tasks (Checklist items)
  const seedTasks: Task[] = [
    {
      id: 'task-1',
      title: 'Restock milk & organic eggs 🥚',
      description: 'Need these for breakfast prep tomorrow.',
      groupId: 'group-tafam',
      assignedTo: 'user-tasbi',
      createdBy: 'user-tasbi',
      completed: true,
      completedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      completedBy: 'user-tasbi',
      proofText: 'Got them from Whole Foods! Egg carton is in the fridge door.',
      proofPhoto: null,
      reactions: [
        { emoji: '👍', byUserId: 'user-alex', byUsername: 'alex' },
        { emoji: '❤️', byUserId: 'user-sam', byUsername: 'sam' }
      ],
      category: 'shopping',
      isStreakHabit: false,
      intervalMinutes: null,
      lastNotifiedAt: null
    },
    {
      id: 'task-2',
      title: 'Drink 3L of Water 💧',
      description: 'Keep hydrated throughout the day.',
      groupId: 'group-tafam',
      assignedTo: 'user-alex',
      createdBy: 'user-tasbi',
      completed: true,
      completedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      completedBy: 'user-alex',
      proofText: 'Finished my third hydroflask bottle just now!',
      proofPhoto: null,
      reactions: [
        { emoji: '❤️', byUserId: 'user-tasbi', byUsername: 'tasbi' },
        { emoji: '🎉', byUserId: 'user-sam', byUsername: 'sam' }
      ],
      category: 'health',
      isStreakHabit: true,
      intervalMinutes: 120, // Remind every 2 hours
      lastNotifiedAt: new Date(Date.now() - 3600000 * 1).toISOString()
    },
    {
      id: 'task-3',
      title: 'Sweep and mop the kitchen floor 🧹',
      description: 'Make sure to get behind the dining table.',
      groupId: 'group-tafam',
      assignedTo: 'user-sam',
      createdBy: 'user-tasbi',
      completed: false,
      completedAt: null,
      completedBy: null,
      proofText: null,
      proofPhoto: null,
      reactions: [],
      category: 'chore',
      isStreakHabit: false,
      intervalMinutes: null,
      lastNotifiedAt: null
    },
    {
      id: 'task-4',
      title: 'Finish biology chapter 4 review 📚',
      description: 'Take detailed notes on cells.',
      groupId: 'group-tafam',
      assignedTo: 'user-alex',
      createdBy: 'user-alex',
      completed: false,
      completedAt: null,
      completedBy: null,
      proofText: null,
      proofPhoto: null,
      reactions: [],
      category: 'study',
      isStreakHabit: false,
      intervalMinutes: null,
      lastNotifiedAt: null
    },
    {
      id: 'task-5',
      title: 'Take a 5-minute screen-free stretch break 🧘',
      description: 'Stand up, look away from screens, stretch arms and legs.',
      groupId: 'group-tafam',
      assignedTo: 'user-alex',
      createdBy: 'user-tasbi',
      completed: true,
      completedAt: new Date().toISOString(),
      completedBy: 'user-alex',
      proofText: 'Stretched on the balcony. Felt very relaxing.',
      proofPhoto: null,
      reactions: [
        { emoji: '💪', byUserId: 'user-tasbi', byUsername: 'tasbi' }
      ],
      category: 'habit',
      isStreakHabit: true,
      intervalMinutes: 180, // Remind every 3 hours
      lastNotifiedAt: null
    }
  ];

  // Create Shopping List Items
  const seedShopping: ShoppingItem[] = [
    {
      id: 'shop-1',
      groupId: 'group-tafam',
      name: 'Organic Bananas 🍌',
      quantity: '1 bunch',
      category: 'Grocery',
      addedBy: 'user-alex',
      checkedOffBy: null,
      completed: false,
      completedAt: null
    },
    {
      id: 'shop-2',
      groupId: 'group-tafam',
      name: 'Dishwasher tablets',
      quantity: '1 pack',
      category: 'Household',
      addedBy: 'user-sam',
      checkedOffBy: 'user-tasbi',
      completed: true,
      completedAt: new Date(Date.now() - 3600000 * 8).toISOString()
    },
    {
      id: 'shop-3',
      groupId: 'group-tafam',
      name: 'Greek Yogurt 🍧',
      quantity: '2 tubs',
      category: 'Grocery',
      addedBy: 'user-tasbi',
      checkedOffBy: null,
      completed: false,
      completedAt: null
    }
  ];

  // Create Mood Logs (For weekly review graphs - past 7 days)
  const seedMoods: MoodLog[] = [];
  const days = 7;
  const moodOptions = ['😊', '🧠', '😴', '😤', '🤒'];
  const moodNotes = [
    'Doing great today, very energetic.',
    'Focused and busy checking things off.',
    'A bit tired, looking forward to the weekend.',
    'Feeling a bit stressed about task deadlines.',
    'Not feeling 100% physically, taking it easy.'
  ];

  const now = new Date();
  for (let i = 0; i < days; i++) {
    const timestamp = new Date(now.getTime() - i * 24 * 3600 * 1000).toISOString();
    
    // Seed for tasbi
    seedMoods.push({
      id: `mood-tasbi-${i}`,
      userId: 'user-tasbi',
      groupId: 'group-tafam',
      emoji: moodOptions[i % 3], // mostly positive
      note: moodNotes[i % 3],
      timestamp
    });

    // Seed for alex
    seedMoods.push({
      id: `mood-alex-${i}`,
      userId: 'user-alex',
      groupId: 'group-tafam',
      emoji: moodOptions[(i + 1) % 4], // varied
      note: moodNotes[(i + 1) % 4],
      timestamp
    });

    // Seed for sam
    seedMoods.push({
      id: `mood-sam-${i}`,
      userId: 'user-sam',
      groupId: 'group-tafam',
      emoji: moodOptions[(i + 2) % 5], // more tired/stressed/sick
      note: moodNotes[(i + 2) % 5],
      timestamp
    });
  }

  // Create Notifications
  const seedNotifications: AppNotification[] = [
    {
      id: 'notif-1',
      groupId: 'group-tafam',
      message: 'tasbi completed "Restock milk & organic eggs 🥚" with proof note.',
      timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
      readBy: ['user-tasbi']
    },
    {
      id: 'notif-2',
      groupId: 'group-tafam',
      message: 'alex completed "Drink 3L of Water 💧" and continued their streak!',
      timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
      readBy: ['user-tasbi']
    },
    {
      id: 'notif-3',
      groupId: 'group-tafam',
      message: 'alex checked off shopping list item "Dishwasher tablets".',
      timestamp: new Date(Date.now() - 3600000 * 8).toISOString(),
      readBy: []
    }
  ];

  // Store in database
  db.setUsers(seedUsers);
  db.setGroups([seedGroup]);
  db.setTasks(seedTasks);
  db.setShopping(seedShopping);
  db.setMoods(seedMoods);
  db.setNotifications(seedNotifications);
  db.setCurrentUserId('user-tasbi'); // default to Mom (Parent)
};
