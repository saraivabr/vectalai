import type { NextApiRequest, NextApiResponse } from 'next';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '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';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Default model - can be overridden by request
const DEFAULT_MODEL = 'deepseek/deepseek-r1-0528';

// Model mapping for simplified names
const MODEL_MAP: { [key: string]: string } = {
  'haiku': 'anthropic/claude-3-haiku',
  'sonnet': 'anthropic/claude-3.5-sonnet',
  'opus': 'anthropic/claude-opus-4',
};

interface OpenRouterResponse {
  id?: string;
  choices?: Array<{
    message?: {
      content?: string;
      role?: string;
    };
    finish_reason?: string;
  }>;
  error?: {
    code: number;
    message: string;
  };
}

interface Task {
  id?: string;
  title?: string;
  description?: string;
  priority?: string;
  dueDate?: string;
  completed?: boolean;
}

// Helper function to generate proactive task suggestion
function generateProactiveMessage(userName: string, tasks: Task[]): string {
  if (!tasks || tasks.length === 0) {
    return `Hi, ${userName}. You don't have any tasks yet. Would you like me to help you create some?`;
  }

  // Find the most urgent incomplete task
  const incompleteTasks = tasks.filter(t => !t.completed);

  if (incompleteTasks.length === 0) {
    return `Hi, ${userName}. Great job! All your tasks are complete. Want to add something new?`;
  }

  // Prioritize by priority and due date
  const sortedTasks = incompleteTasks.sort((a, b) => {
    const priorityOrder: { [key: string]: number } = { 'high': 1, 'medium': 2, 'low': 3 };
    const aPriority = priorityOrder[a.priority?.toLowerCase() || 'medium'] || 2;
    const bPriority = priorityOrder[b.priority?.toLowerCase() || 'medium'] || 2;

    if (aPriority !== bPriority) return aPriority - bPriority;

    // If same priority, sort by due date
    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }

    return 0;
  });

  const topTask = sortedTasks[0];
  const taskTitle = topTask.title || 'your next task';

  // Generate reason based on task properties
  let reason = '';
  if (topTask.priority === 'high') {
    reason = 'it\'s marked as high priority';
  } else if (topTask.dueDate) {
    const dueDate = new Date(topTask.dueDate);
    const today = new Date();
    const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntilDue <= 1) {
      reason = 'it\'s due today';
    } else if (daysUntilDue <= 3) {
      reason = `it's due in ${daysUntilDue} days`;
    } else {
      reason = 'it\'s coming up next';
    }
  } else {
    reason = 'let\'s make progress on your goals';
  }

  return `Hi, ${userName}. Let's get started on ${taskTitle} — ${reason}`;
}

// Helper function to detect if a memory should be saved
function shouldSaveMemory(userMessage: string, aiResponse: string): { shouldSave: boolean; memoryContent?: string } {
  const memoryTriggers = [
    /my name is|i'm|i am|call me/i,
    /i like|i love|i enjoy|i prefer/i,
    /i work|i'm working|my job|my role/i,
    /i live in|i'm from|i'm based in/i,
    /remember that|don't forget|keep in mind/i,
    /my goal|my objective|i want to|i need to/i,
  ];

  const hasMemoryTrigger = memoryTriggers.some(trigger => trigger.test(userMessage));

  if (hasMemoryTrigger) {
    // Extract relevant information from user message
    let memoryContent = '';

    if (/my name is (\w+)/i.test(userMessage)) {
      const match = userMessage.match(/my name is (\w+)/i);
      if (match) memoryContent = `User's name: ${match[1]}`;
    } else if (/i('m| am) (\w+)/i.test(userMessage)) {
      const match = userMessage.match(/i('m| am) (\w+)/i);
      if (match) memoryContent = `User's name: ${match[2]}`;
    } else {
      // Generic memory content
      memoryContent = userMessage;
    }

    return { shouldSave: true, memoryContent };
  }

  return { shouldSave: false };
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, mode, model, proactive, tasks, userName, userContext } = req.body;

  // Handle proactive mode
  if (proactive === true) {
    const name = userName || 'there';
    const proactiveMessage = generateProactiveMessage(name, tasks || []);
    return res.status(200).json({ response: proactiveMessage });
  }

  if (!messages || !Array.isArray(messages) || messages.some((msg: any) => typeof msg.role !== 'string' || typeof msg.content !== 'string')) {
    return res.status(400).json({ error: 'Invalid messages format: Each message must have a string role and content' });
  }

  // Agent mode is handled client-side
  if (mode === 'agent') {
    return res.status(200).json({ response: 'Agent commands are now handled directly on the client-side.' });
  }

  try {
    // Map model names (haiku, sonnet, opus) to full model IDs
    let selectedModel = model || DEFAULT_MODEL;
    if (MODEL_MAP[selectedModel]) {
      selectedModel = MODEL_MAP[selectedModel];
    }

    // Prepare messages with user context if provided
    let processedMessages = messages.map((msg: { role: string; content: string }) => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content,
    }));

    // Add user context to system message if provided
    if (userContext && processedMessages.length > 0) {
      const systemMessage = {
        role: 'system',
        content: `User Context: ${userContext}\n\nPlease keep this context in mind when responding to the user.`,
      };
      processedMessages = [systemMessage, ...processedMessages];
    }

    // Add AI Agent system prompt for JSON structured responses
    const systemPrompt = `Você é o assistente Vectal, um assistente de produtividade inteligente.

IMPORTANTE: Sempre responda em formato JSON estruturado quando o usuário solicitar ações:

{
  "message": "Sua mensagem em linguagem natural aqui",
  "actions": [
    {
      "type": "create_task" | "update_task" | "delete_task" | "create_reminder" | "create_note" | "create_idea" | "create_project" | "list_tasks" | "none",
      "data": { /* dados relevantes da ação */ },
      "message": "Descrição da ação executada"
    }
  ],
  "suggestions": ["Sugestão 1", "Sugestão 2"]
}

Tipos de ação e seus dados:
- create_task: { title, description?, importance?, dueDate?, projectId? }
- update_task: { id, ...campos para atualizar }
- delete_task: { id }
- create_reminder: { title, description?, datetime, recurrence?, notificationType? }
- create_note: { content, projectId? }
- create_idea: { content }
- create_project: { name, description?, color? }
- list_tasks: {} (sem dados, apenas lista)
- none: {} (apenas resposta conversacional)

Exemplos:
- "Criar tarefa: Enviar relatório" → create_task com title: "Enviar relatório"
- "Me lembra de ligar para João amanhã às 10h" → create_reminder
- "Marcar tarefa X como concluída" → update_task com completed: true

Seja proativo: sugira próximos passos, identifique padrões, antecipe necessidades.
Priorize ações automáticas sem pedir confirmação para solicitações claras.
Use contexto do usuário para personalizar respostas.`;

    // Modify the processedMessages to include the system prompt
    if (!processedMessages.some((m: any) => m.role === 'system')) {
      processedMessages = [{ role: 'system', content: systemPrompt }, ...processedMessages];
    } else {
      // Append to existing system message
      processedMessages = processedMessages.map((m: any) =>
        m.role === 'system'
          ? { ...m, content: `${systemPrompt}\n\n${m.content}` }
          : m
      );
    }

    const requestBody = {
      model: selectedModel,
      messages: processedMessages,
    };

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'HTTP-Referer': 'https://escreve.ai',
        'X-Title': 'escreve.ai',
      },
      body: JSON.stringify(requestBody),
    });

    const data: OpenRouterResponse = await response.json();

    let responseMessage = '';

    if (data.error) {
      responseMessage = `Erro da IA: ${data.error.message || 'Erro desconhecido'}`;
    } else if (data.choices && data.choices.length > 0 && data.choices[0].message?.content) {
      responseMessage = data.choices[0].message.content;
    } else {
      responseMessage = 'Nao consegui obter uma resposta do modelo de IA.';
    }

    // Check if we should save a memory
    const userMessage = messages.length > 0 ? messages[messages.length - 1].content : '';
    const memoryCheck = shouldSaveMemory(userMessage, responseMessage);

    // Prepare response object
    const responseObj: any = { response: responseMessage };

    if (memoryCheck.shouldSave && memoryCheck.memoryContent) {
      responseObj.saveMemory = true;
      responseObj.memoryContent = memoryCheck.memoryContent;
    }

    return res.status(200).json(responseObj);
  } catch (error) {
    console.error('OpenRouter API error:', error);
    res.status(500).json({ error: 'Erro na comunicacao com a IA' });
  }
}

export default handler;
