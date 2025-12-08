import { addTask, updateTask, deleteTask, addReminder, addNote, addIdea, addProject, Task, Reminder } from './storage';

export interface AIAction {
  type: 'create_task' | 'update_task' | 'delete_task' | 'create_reminder' | 'create_note' | 'create_idea' | 'create_project' | 'list_tasks' | 'none';
  data?: any;
  message: string;
}

export interface AIResponse {
  message: string;
  actions: AIAction[];
  suggestions?: string[];
}

export const executeAIAction = async (action: AIAction): Promise<boolean> => {
  try {
    switch (action.type) {
      case 'create_task':
        await addTask({
          ...action.data,
          completed: false,
          createdAt: new Date().toISOString()
        } as Task);
        return true;

      case 'update_task':
        if (action.data?.id) {
          await updateTask(action.data.id, action.data);
          return true;
        }
        return false;

      case 'delete_task':
        if (action.data?.id) {
          await deleteTask(action.data.id);
          return true;
        }
        return false;

      case 'create_reminder':
        await addReminder({
          ...action.data,
          status: 'pending',
          createdAt: new Date().toISOString()
        } as Reminder);
        return true;

      case 'create_note':
        await addNote({
          ...action.data,
          createdAt: new Date().toISOString()
        });
        return true;

      case 'create_idea':
        await addIdea({
          ...action.data,
          createdAt: new Date().toISOString()
        });
        return true;

      case 'create_project':
        await addProject({
          ...action.data,
          createdAt: new Date().toISOString()
        });
        return true;

      default:
        return false;
    }
  } catch (error) {
    console.error('Error executing AI action:', error);
    return false;
  }
};

export const parseAIResponse = (response: string): AIResponse => {
  try {
    // Try to parse JSON from response
    const jsonMatch = response.match(/```json\n?([\s\S]*?)\n?```/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[1]);
      return parsed as AIResponse;
    }

    // Try direct JSON parse
    if (response.trim().startsWith('{')) {
      const parsed = JSON.parse(response);
      return parsed as AIResponse;
    }

    // Return as plain message
    return {
      message: response,
      actions: []
    };
  } catch {
    return {
      message: response,
      actions: []
    };
  }
};
