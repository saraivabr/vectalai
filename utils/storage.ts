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


import { db, collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from './firebase-db';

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