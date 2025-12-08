import type { NextApiRequest, NextApiResponse } from 'next';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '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';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Default model - can be overridden by request
const DEFAULT_MODEL = 'deepseek/deepseek-r1-0528';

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

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, mode, model } = req.body;

  if (!messages || !Array.isArray(messages) || messages.some((msg: any) => typeof msg.role !== 'string' || typeof msg.content !== 'string')) {
    return res.status(400).json({ error: 'Invalid messages format: Each message must have a string role and content' });
  }

  // Agent mode is handled client-side
  if (mode === 'agent') {
    return res.status(200).json({ response: 'Agent commands are now handled directly on the client-side.' });
  }

  try {
    const selectedModel = model || DEFAULT_MODEL;

    const requestBody = {
      model: selectedModel,
      messages: messages.map((msg: { role: string; content: string }) => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      })),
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

    return res.status(200).json({ response: responseMessage });
  } catch (error) {
    console.error('OpenRouter API error:', error);
    res.status(500).json({ error: 'Erro na comunicacao com a IA' });
  }
}

export default handler;
