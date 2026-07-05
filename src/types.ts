export type UserRole = 'Parent' | 'Student' | 'Roommate';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  avatar: string; // Emoji or image URL
  groupId: string | null;
  mood: string | null; // e.g. "😊"
  moodNote: string | null;
  moodUpdatedAt: string | null;
  streakCount: number;
  streakLastUpdated: string | null; // "YYYY-MM-DD"
}

export interface Group {
  id: string;
  name: string;
  inviteCode: string;
  memberIds: string[];
}

export type TaskCategory = 'chore' | 'study' | 'health' | 'shopping' | 'habit' | 'other';

export interface TaskReaction {
  emoji: string;
  byUserId: string;
  byUsername: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  groupId: string;
  assignedTo: string | null; // userId
  createdBy: string; // userId
  completed: boolean;
  completedAt: string | null; // ISO string
  completedBy: string | null; // userId
  proofText: string | null;
  proofPhoto: string | null; // base64 string
  reactions: TaskReaction[];
  category: TaskCategory;
  isStreakHabit: boolean;
  intervalMinutes: number | null; // for periodic reminders in-app
  lastNotifiedAt: string | null; // ISO string for tracking when notification was sent
}

export interface ShoppingItem {
  id: string;
  groupId: string;
  name: string;
  quantity: string;
  category: string;
  addedBy: string; // userId
  checkedOffBy: string | null; // userId
  completed: boolean;
  completedAt: string | null;
}

export interface MoodLog {
  id: string;
  userId: string;
  groupId: string;
  emoji: string;
  note: string;
  timestamp: string; // ISO string
}

export interface AppNotification {
  id: string;
  groupId: string;
  message: string;
  timestamp: string; // ISO string
  readBy: string[]; // userIds
}
