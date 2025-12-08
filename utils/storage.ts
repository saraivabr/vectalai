export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  dueDate?: string; // Optional: ISO date string
  importance?: 'Min' | 'Low' | 'Med' | 'High' | 'Max'; // Optional
  description?: string; // Optional
  checklist?: { id: string; content: string; completed: boolean }[]; // Optional
  projectId?: string; // Optional: ID of associated project
  recurring?: boolean; // Optional
  recurringDetails?: string; // Optional: e.g., "daily", "weekly"
  isFocusOfDay?: boolean; // NEW: Mark as focus of the day
  comments?: { id: string; content: string; createdAt: string }[]; // NEW: Task comments
  assigneeId?: string; // User ID of assigned team member
  teamId?: string; // Team this task belongs to
}

export interface Project {
  id?: string;
  name: string;
  description: string;
  createdAt: string;
  context?: string;
  excludeUserContext?: boolean;
  color?: string;
}

export interface Note {
  id?: string;
  content: string;
  createdAt: string;
  pinned?: boolean;
  savedByAI?: boolean;
  type?: 'note' | 'memory';
  projectId?: string;
}

export interface Idea {
  id?: string;
  content: string;
  createdAt: string;
}

export interface Memory {
  id?: string;
  content: string;
  type: 'note' | 'memory';
  createdAt: string;
  isPinned: boolean;
  savedByAI: boolean;
  projectId?: string;
}

export interface UserContext {
  id?: string;
  userId: string;
  name?: string;
  workingHours?: string;
  timezone?: string;
  preferences?: {
    language?: string;
    workStyle?: string;
    priorities?: string;
    communicationStyle?: string;
    [key: string]: any;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface Workflow {
  id?: string;
  name: string;
  trigger: 'chat_message_sent' | 'task_created' | 'task_completed';
  action: 'save_memory' | 'create_task' | 'send_notification';
  enabled: boolean;
  lastExecution?: string;
  createdAt: string;
}


import { db, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, setDoc } from './firebase-db';

// Firestore CRUD for Tasks
export const getTasks = async () => {
  const snapshot = await getDocs(collection(db, 'tasks'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
export const addTask = async (task: Task) => {
  return await addDoc(collection(db, 'tasks'), task);
};
export const updateTask = async (id: string, data: Partial<Task>) => {
  return await updateDoc(doc(db, 'tasks', id), data);
};
export const deleteTask = async (id: string) => {
  return await deleteDoc(doc(db, 'tasks', id));
};

// Firestore CRUD for Projects
export const getProjects = async () => {
  const snapshot = await getDocs(collection(db, 'projects'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
export const addProject = async (project: Project) => {
  return await addDoc(collection(db, 'projects'), project);
};
export const updateProject = async (id: string, data: Partial<Project>) => {
  return await updateDoc(doc(db, 'projects', id), data);
};
export const deleteProject = async (id: string) => {
  return await deleteDoc(doc(db, 'projects', id));
};

// Firestore CRUD for Notes
export const getNotes = async () => {
  const snapshot = await getDocs(collection(db, 'notes'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
export const addNote = async (note: Note) => {
  return await addDoc(collection(db, 'notes'), note);
};
export const updateNote = async (id: string, data: Partial<Note>) => {
  return await updateDoc(doc(db, 'notes', id), data);
};
export const deleteNote = async (id: string) => {
  return await deleteDoc(doc(db, 'notes', id));
};
export const pinNote = async (id: string, pinned: boolean) => {
  return await updateDoc(doc(db, 'notes', id), { pinned });
};

// Firestore CRUD for Ideas
export const getIdeas = async () => {
  const snapshot = await getDocs(collection(db, 'ideas'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
export const addIdea = async (idea: Idea) => {
  return await addDoc(collection(db, 'ideas'), idea);
};
export const updateIdea = async (id: string, data: Partial<Idea>) => {
  return await updateDoc(doc(db, 'ideas', id), data);
};
export const deleteIdea = async (id: string) => {
  return await deleteDoc(doc(db, 'ideas', id));
};

// Firestore CRUD for Memories
export const getMemories = async () => {
  const snapshot = await getDocs(collection(db, 'memories'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
export const addMemory = async (memory: Memory) => {
  return await addDoc(collection(db, 'memories'), memory);
};
export const updateMemory = async (id: string, data: Partial<Memory>) => {
  return await updateDoc(doc(db, 'memories', id), data);
};
export const deleteMemory = async (id: string) => {
  return await deleteDoc(doc(db, 'memories', id));
};
export const pinMemory = async (id: string, isPinned: boolean) => {
  return await updateDoc(doc(db, 'memories', id), { isPinned });
};
export const getMemoriesByType = async (type: 'note' | 'memory') => {
  const snapshot = await getDocs(collection(db, 'memories'));
  return snapshot.docs
    .map(doc => ({ id: doc.id, ...doc.data() }))
    .filter((memory: any) => memory.type === type);
};

// Firestore CRUD for UserContext
export const getUserContext = async (userId: string): Promise<UserContext | null> => {
  try {
    const snapshot = await getDocs(collection(db, 'userContext'));
    const contexts = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as UserContext[];
    const userContextDoc = contexts.find(ctx => ctx.userId === userId);
    return userContextDoc || null;
  } catch (error) {
    console.error('Error getting user context:', error);
    return null;
  }
};

export const updateUserContext = async (userId: string, data: Partial<UserContext>) => {
  try {
    const snapshot = await getDocs(collection(db, 'userContext'));
    const contexts = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as UserContext[];
    const existingContext = contexts.find(ctx => ctx.userId === userId);

    const contextData = {
      ...data,
      userId,
      updatedAt: new Date().toISOString(),
    };

    if (existingContext && existingContext.id) {
      // Update existing context
      return await updateDoc(doc(db, 'userContext', existingContext.id), contextData);
    } else {
      // Create new context
      return await addDoc(collection(db, 'userContext'), {
        ...contextData,
        createdAt: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error('Error updating user context:', error);
    throw error;
  }
};

export interface Feedback {
  id?: string;
  messageId: string;
  rating: 'up' | 'down';
  timestamp: string;
  userId: string;
  messageContent?: string;
}

export const getFeedback = async () => {
  const snapshot = await getDocs(collection(db, 'feedback'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addFeedback = async (feedback: Feedback) => {
  return await addDoc(collection(db, 'feedback'), feedback);
};

export const getFeedbackByMessageId = async (messageId: string) => {
  const snapshot = await getDocs(collection(db, 'feedback'));
  const feedbacks = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Feedback[];
  return feedbacks.find(f => f.messageId === messageId) || null;
};

// Streak Management Functions
export const updateStreak = async (userId: string) => {
  try {
    const today = new Date().toDateString();
    const userRef = doc(db, 'userStats', userId);
    const stats = await getDoc(userRef);
    const data = stats.data();

    if (data?.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      const newStreak = data?.lastActiveDate === yesterday ? (data.dayStreak || 0) + 1 : 1;
      await setDoc(userRef, {
        dayStreak: newStreak,
        lastActiveDate: today
      }, { merge: true });
      return newStreak;
    }
    return data?.dayStreak || 1;
  } catch (error) {
    console.error('Error updating streak:', error);
    return 0;
  }
};

export const getStreak = async (userId: string) => {
  try {
    const userRef = doc(db, 'userStats', userId);
    const stats = await getDoc(userRef);
    return stats.data()?.dayStreak || 0;
  } catch (error) {
    console.error('Error getting streak:', error);
    return 0;
  }
};

// Firestore CRUD for Workflows
export const getWorkflows = async () => {
  const snapshot = await getDocs(collection(db, 'workflows'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addWorkflow = async (workflow: Workflow) => {
  return await addDoc(collection(db, 'workflows'), workflow);
};

export const updateWorkflow = async (id: string, data: Partial<Workflow>) => {
  return await updateDoc(doc(db, 'workflows', id), data);
};

export const deleteWorkflow = async (id: string) => {
  return await deleteDoc(doc(db, 'workflows', id));
};

// User Stats Interface
export interface UserStats {
  id?: string;
  userId?: string;
  todayRank: number;
  globalRank: number;
  tasksCompleted: number;
  messagesSent: number;
  dayStreak: number;
  lastActiveDate: string;
  username: string;
}

// Firestore CRUD for User Stats
export const getUserStats = async (userId: string): Promise<UserStats | null> => {
  try {
    const snapshot = await getDocs(collection(db, 'userStats'));
    const stats = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as UserStats[];
    const userStats = stats.find(s => s.userId === userId);

    if (!userStats) {
      // Create default stats if not found
      const defaultStats: UserStats = {
        userId,
        todayRank: 0,
        globalRank: 0,
        tasksCompleted: 0,
        messagesSent: 0,
        dayStreak: 0,
        lastActiveDate: new Date().toISOString(),
        username: '',
      };
      const docRef = await addDoc(collection(db, 'userStats'), defaultStats);
      return { ...defaultStats, id: docRef.id };
    }

    return userStats;
  } catch (error) {
    console.error('Error getting user stats:', error);
    return null;
  }
};

export const updateUserStats = async (userId: string, data: Partial<UserStats>) => {
  try {
    const snapshot = await getDocs(collection(db, 'userStats'));
    const stats = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as UserStats[];
    const existingStats = stats.find(s => s.userId === userId);

    const statsData = {
      ...data,
      userId,
      lastActiveDate: new Date().toISOString(),
    };

    if (existingStats && existingStats.id) {
      return await updateDoc(doc(db, 'userStats', existingStats.id), statsData);
    } else {
      return await addDoc(collection(db, 'userStats'), statsData);
    }
  } catch (error) {
    console.error('Error updating user stats:', error);
    throw error;
  }
};

export const incrementTasksCompleted = async (userId: string) => {
  const stats = await getUserStats(userId);
  if (stats) {
    await updateUserStats(userId, {
      tasksCompleted: (stats.tasksCompleted || 0) + 1,
    });
  }
};

export const incrementMessagesSent = async (userId: string) => {
  const stats = await getUserStats(userId);
  if (stats) {
    await updateUserStats(userId, {
      messagesSent: (stats.messagesSent || 0) + 1,
    });
  }
};

export const updateDayStreak = async (userId: string) => {
  const stats = await getUserStats(userId);
  if (stats) {
    const lastActive = new Date(stats.lastActiveDate);
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));

    let newStreak = stats.dayStreak || 0;
    if (daysDiff === 1) {
      newStreak += 1;
    } else if (daysDiff > 1) {
      newStreak = 1;
    }

    await updateUserStats(userId, {
      dayStreak: newStreak,
    });
  }
};

// Focus of Day Task Management
export const getFocusOfDayTask = async (): Promise<Task | null> => {
  const tasks = await getTasks() as Task[];

  // First, check for explicitly set focus of day
  const focusTask = tasks.find(t => t.isFocusOfDay && !t.completed);
  if (focusTask) return focusTask;

  // Otherwise, get highest priority incomplete task
  const incompleteTasks = tasks.filter(t => !t.completed);
  if (incompleteTasks.length === 0) return null;

  // Sort by priority and due date
  const priorityOrder = { 'Max': 1, 'High': 2, 'Med': 3, 'Low': 4, 'Min': 5 };

  incompleteTasks.sort((a, b) => {
    const aPriority = priorityOrder[a.importance || 'Med'] || 3;
    const bPriority = priorityOrder[b.importance || 'Med'] || 3;

    if (aPriority !== bPriority) return aPriority - bPriority;

    // If same priority, sort by due date (earlier first)
    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;

    return 0;
  });

  return incompleteTasks[0] || null;
};

export const setFocusOfDayTask = async (taskId: string): Promise<void> => {
  const tasks = await getTasks() as Task[];

  // Clear previous focus
  for (const task of tasks) {
    if (task.isFocusOfDay && task.id !== taskId) {
      await updateTask(task.id, { isFocusOfDay: false });
    }
  }

  // Set new focus
  await updateTask(taskId, { isFocusOfDay: true });
};

// Reminder Interface
export interface Reminder {
  id?: string;
  title: string;
  description?: string;
  datetime: string; // ISO datetime
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  notificationType: 'push' | 'email' | 'both';
  linkedTaskId?: string;
  linkedProjectId?: string;
  userId: string;
  status: 'pending' | 'triggered' | 'dismissed';
  createdAt: string;
}

// CRUD for Reminders
export const getReminders = async () => {
  const snapshot = await getDocs(collection(db, 'reminders'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addReminder = async (reminder: Reminder) => {
  return await addDoc(collection(db, 'reminders'), reminder);
};

export const updateReminder = async (id: string, data: Partial<Reminder>) => {
  return await updateDoc(doc(db, 'reminders', id), data);
};

export const deleteReminder = async (id: string) => {
  return await deleteDoc(doc(db, 'reminders', id));
};

export const getPendingReminders = async () => {
  const reminders = await getReminders() as Reminder[];
  const now = new Date();
  return reminders.filter(r =>
    r.status === 'pending' && new Date(r.datetime) <= now
  );
};

// Habit Interface
export interface Habit {
  id?: string;
  name: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'custom';
  customDays?: number[]; // 0-6 for Sunday-Saturday
  targetCount: number; // times per frequency period
  currentStreak: number;
  longestStreak: number;
  completedDates: string[]; // ISO date strings
  color: string;
  icon?: string;
  userId: string;
  createdAt: string;
  isArchived?: boolean;
}

export interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
  avatarUrl?: string;
}

export interface Team {
  id?: string;
  name: string;
  description?: string;
  ownerId: string;
  members: TeamMember[];
  color: string;
  createdAt: string;
}

// CRUD for Habits
export const getHabits = async () => {
  const snapshot = await getDocs(collection(db, 'habits'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addHabit = async (habit: Habit) => {
  return await addDoc(collection(db, 'habits'), habit);
};

export const updateHabit = async (id: string, data: Partial<Habit>) => {
  return await updateDoc(doc(db, 'habits', id), data);
};

export const deleteHabit = async (id: string) => {
  return await deleteDoc(doc(db, 'habits', id));
};

export const completeHabitForDate = async (id: string, date: string) => {
  const habits = await getHabits() as Habit[];
  const habit = habits.find(h => h.id === id);
  if (!habit) return;

  const dateStr = new Date(date).toISOString().split('T')[0];
  const completedDates = habit.completedDates || [];

  if (completedDates.includes(dateStr)) {
    // Already completed, remove it
    const updated = completedDates.filter(d => d !== dateStr);
    await updateHabit(id, { completedDates: updated });
  } else {
    // Add completion
    const updated = [...completedDates, dateStr];

    // Calculate streak
    let streak = 1;
    const sortedDates = updated.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    for (let i = 1; i < sortedDates.length; i++) {
      const prevDate = new Date(sortedDates[i - 1]);
      const currDate = new Date(sortedDates[i]);
      const diffDays = Math.floor((prevDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        streak++;
      } else {
        break;
      }
    }

    await updateHabit(id, {
      completedDates: updated,
      currentStreak: streak,
      longestStreak: Math.max(habit.longestStreak || 0, streak)
    });
  }
};

// CRUD for Teams
export const getTeams = async () => {
  const snapshot = await getDocs(collection(db, 'teams'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addTeam = async (team: Team) => {
  return await addDoc(collection(db, 'teams'), team);
};

export const updateTeam = async (id: string, data: Partial<Team>) => {
  return await updateDoc(doc(db, 'teams', id), data);
};

export const deleteTeam = async (id: string) => {
  return await deleteDoc(doc(db, 'teams', id));
};

export const getUserTeams = async (userId: string) => {
  const teams = await getTeams() as Team[];
  return teams.filter(t =>
    t.ownerId === userId || t.members.some(m => m.id === userId)
  );
};

export const addTeamMember = async (teamId: string, member: TeamMember) => {
  const teams = await getTeams() as Team[];
  const team = teams.find(t => t.id === teamId);
  if (!team) return;

  const updatedMembers = [...team.members, member];
  await updateTeam(teamId, { members: updatedMembers });
};

export const removeTeamMember = async (teamId: string, memberId: string) => {
  const teams = await getTeams() as Team[];
  const team = teams.find(t => t.id === teamId);
  if (!team) return;

  const updatedMembers = team.members.filter(m => m.id !== memberId);
  await updateTeam(teamId, { members: updatedMembers });
};