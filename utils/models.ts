// OpenRouter model selection
export const MODELS = [
  { name: 'DeepSeek R1', id: 'deepseek/deepseek-r1-0528', locked: false },
  { name: 'Claude 3.5 Sonnet', id: 'anthropic/claude-3.5-sonnet', locked: false },
  { name: 'GPT-4o', id: 'openai/gpt-4o', locked: false },
  { name: 'GPT-4o Mini', id: 'openai/gpt-4o-mini', locked: false },
  { name: 'Gemini 2.0 Flash', id: 'google/gemini-2.0-flash-exp:free', locked: false },
  { name: 'Llama 3.3 70B', id: 'meta-llama/llama-3.3-70b-instruct', locked: false },
  { name: 'Mistral Large', id: 'mistralai/mistral-large-2411', locked: false },
  { name: 'Qwen 2.5 72B', id: 'qwen/qwen-2.5-72b-instruct', locked: false },
];

export function getAvailableModels() {
  return MODELS;
}

export function getModelById(id: string) {
  return MODELS.find(m => m.id === id);
}

export function getModelByName(name: string) {
  return MODELS.find(m => m.name === name);
}
