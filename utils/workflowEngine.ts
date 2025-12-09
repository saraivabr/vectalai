import { Workflow, getWorkflows, updateWorkflow, addMemory, addTask, Memory, Task } from './storage';
import { db, collection, addDoc } from './firebase-db';

export interface WorkflowContext {
  userId: string;
  triggerData: any;
  triggerType: Workflow['trigger'];
}

export interface WorkflowExecution {
  id?: string;
  workflowId: string;
  workflowName: string;
  trigger: string;
  action: string;
  success: boolean;
  errorMessage?: string;
  executedAt: string;
  userId: string;
}

// Adicionar histórico de execução
const addWorkflowExecution = async (execution: WorkflowExecution) => {
  try {
    return await addDoc(collection(db, 'workflowExecutions'), execution);
  } catch (error) {
    console.error('Erro ao salvar histórico de workflow:', error);
  }
};

export const executeWorkflows = async (context: WorkflowContext): Promise<void> => {
  const workflows = await getWorkflows() as Workflow[];
  const activeWorkflows = workflows.filter(
    w => w.enabled && w.trigger === context.triggerType
  );

  for (const workflow of activeWorkflows) {
    let success = true;
    let errorMessage: string | undefined;

    try {
      await executeWorkflowAction(workflow, context);

      // Atualizar lastExecution no workflow
      await updateWorkflow(workflow.id!, {
        lastExecution: new Date().toISOString()
      });
    } catch (error) {
      success = false;
      errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`Workflow ${workflow.id} execution failed:`, error);
    }

    // Salvar histórico de execução
    await addWorkflowExecution({
      workflowId: workflow.id!,
      workflowName: workflow.name,
      trigger: workflow.trigger,
      action: workflow.action,
      success,
      errorMessage,
      executedAt: new Date().toISOString(),
      userId: context.userId,
    });
  }
};

const executeWorkflowAction = async (workflow: Workflow, context: WorkflowContext): Promise<void> => {
  switch (workflow.action) {
    case 'save_memory':
      if (context.triggerData?.content) {
        await addMemory({
          content: context.triggerData.content,
          type: 'memory',
          createdAt: new Date().toISOString(),
          isPinned: false,
          savedByAI: true
        } as Memory);
      }
      break;

    case 'create_task':
      if (context.triggerData?.title || context.triggerData?.content) {
        await addTask({
          title: context.triggerData.title || context.triggerData.content,
          completed: false,
          createdAt: new Date().toISOString()
        } as Task);
      }
      break;

    case 'send_notification':
      // Browser notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Workflow Notification', {
          body: context.triggerData?.message || 'Workflow executado!',
          icon: '/favicon.ico'
        });
      }
      break;
  }
};

// Trigger helpers
export const triggerChatMessageWorkflow = async (userId: string, message: string) => {
  await executeWorkflows({
    userId,
    triggerData: { content: message },
    triggerType: 'chat_message_sent'
  });
};

export const triggerTaskCreatedWorkflow = async (userId: string, task: Task) => {
  await executeWorkflows({
    userId,
    triggerData: task,
    triggerType: 'task_created'
  });
};

export const triggerTaskCompletedWorkflow = async (userId: string, task: Task) => {
  await executeWorkflows({
    userId,
    triggerData: task,
    triggerType: 'task_completed'
  });
};
