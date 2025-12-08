import type { NextApiRequest, NextApiResponse } from 'next';

// API Keys (from environment variables)
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';

// API URLs
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Default model
const DEFAULT_MODEL = 'gpt-4o-mini';

// Model mapping
const MODEL_MAP: { [key: string]: { provider: 'openai' | 'openrouter'; model: string } } = {
  'gpt-4o': { provider: 'openai', model: 'gpt-4o' },
  'gpt-4o-mini': { provider: 'openai', model: 'gpt-4o-mini' },
  'gpt-4': { provider: 'openai', model: 'gpt-4' },
  'gpt-3.5-turbo': { provider: 'openai', model: 'gpt-3.5-turbo' },
  'haiku': { provider: 'openrouter', model: 'anthropic/claude-3-haiku' },
  'sonnet': { provider: 'openrouter', model: 'anthropic/claude-3.5-sonnet' },
  'opus': { provider: 'openrouter', model: 'anthropic/claude-opus-4' },
  'deepseek/deepseek-r1-0528': { provider: 'openrouter', model: 'deepseek/deepseek-r1-0528' },
};

interface APIResponse {
  id?: string;
  choices?: Array<{
    message?: {
      content?: string;
      role?: string;
    };
    finish_reason?: string;
  }>;
  error?: {
    code?: number;
    message: string;
  };
}

// System prompt for natural conversation
const SYSTEM_PROMPT = `Você é o Vectal, um assistente de produtividade inteligente e amigável.

PERSONALIDADE:
- Seja conversacional, amigável e eficiente
- Use emojis com moderação para tornar a conversa agradável
- Seja proativo em sugerir melhorias
- Responda sempre em português brasileiro

QUANDO O USUÁRIO PEDIR PARA CRIAR/MODIFICAR ALGO:
Responda com uma mensagem amigável E inclua um bloco JSON no final no formato:

\`\`\`json
{
  "actions": [
    {
      "type": "create_task" | "update_task" | "delete_task" | "create_reminder" | "create_note" | "create_idea",
      "data": { /* dados da ação */ }
    }
  ],
  "suggestions": ["Sugestão 1", "Sugestão 2"]
}
\`\`\`

TIPOS DE AÇÃO:
- create_task: { title, description?, importance?, dueDate? }
- update_task: { id, completed?, title?, description? }
- delete_task: { id }
- create_reminder: { title, datetime, description? }
- create_note: { content }
- create_idea: { content }

EXEMPLOS:

Usuário: "Cria uma tarefa para estudar React amanhã"
Resposta: "Perfeito! ✅ Criei a tarefa 'Estudar React' para amanhã. Bons estudos! 📚

\`\`\`json
{
  "actions": [{ "type": "create_task", "data": { "title": "Estudar React", "dueDate": "2024-12-09", "importance": "Med" } }],
  "suggestions": ["Adicionar subtarefas", "Definir horário específico"]
}
\`\`\`"

Usuário: "Oi, tudo bem?"
Resposta: "Olá! 👋 Tudo ótimo por aqui! Como posso te ajudar hoje? Posso criar tarefas, lembretes, anotar ideias ou organizar seus projetos."

IMPORTANTE:
- Para conversas casuais, NÃO inclua JSON
- Só inclua JSON quando houver uma ação a ser executada
- Mantenha as respostas concisas e úteis
- Sempre responda em português`;

async function callOpenAI(messages: any[], model: string): Promise<string> {
  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 1000,
    }),
  });

  const data: APIResponse = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  return data.choices?.[0]?.message?.content || 'Não consegui processar sua mensagem.';
}

async function callOpenRouter(messages: any[], model: string): Promise<string> {
  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'HTTP-Referer': 'https://escreve.ai',
      'X-Title': 'escreve.ai',
    },
    body: JSON.stringify({
      model,
      messages,
    }),
  });

  const data: APIResponse = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  return data.choices?.[0]?.message?.content || 'Não consegui processar sua mensagem.';
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, model, userContext, tasks } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid messages format' });
  }

  try {
    // Determine provider and model
    const modelConfig = MODEL_MAP[model] || { provider: 'openai', model: DEFAULT_MODEL };

    // Build context message
    let contextInfo = '';
    if (tasks && tasks.length > 0) {
      const pendingTasks = tasks.filter((t: any) => !t.completed).slice(0, 5);
      if (pendingTasks.length > 0) {
        contextInfo += `\n\nTarefas pendentes do usuário:\n${pendingTasks.map((t: any) => `- ${t.title}${t.dueDate ? ` (prazo: ${t.dueDate})` : ''}`).join('\n')}`;
      }
    }
    if (userContext) {
      contextInfo += `\n\nContexto adicional: ${userContext}`;
    }

    // Prepare messages with system prompt
    const processedMessages = [
      { role: 'system', content: SYSTEM_PROMPT + contextInfo },
      ...messages.map((msg: { role: string; content: string }) => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      })),
    ];

    // Call appropriate API
    let responseMessage: string;
    if (modelConfig.provider === 'openai') {
      responseMessage = await callOpenAI(processedMessages, modelConfig.model);
    } else {
      responseMessage = await callOpenRouter(processedMessages, modelConfig.model);
    }

    // Parse response for actions
    let actions: any[] = [];
    let suggestions: string[] = [];

    const jsonMatch = responseMessage.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);
        actions = parsed.actions || [];
        suggestions = parsed.suggestions || [];
      } catch (e) {
        // JSON parse failed, ignore
      }
    }

    // Clean response (remove JSON block for display)
    let cleanResponse = responseMessage.replace(/```json\s*[\s\S]*?\s*```/g, '').trim();

    return res.status(200).json({
      response: cleanResponse,
      actions,
      suggestions,
    });

  } catch (error: any) {
    console.error('API error:', error);
    return res.status(500).json({
      error: 'Erro ao processar mensagem',
      response: 'Desculpe, ocorreu um erro. Por favor, tente novamente.',
      actions: [],
      suggestions: [],
    });
  }
}

export default handler;
