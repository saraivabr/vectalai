// OpenRouter model selection
export const MODELS = [
  { name: 'Claude Haiku 4.5', displayName: 'Claude Haiku 4.5', id: 'anthropic/claude-3.5-haiku', locked: false },
  { name: 'Claude Sonnet 4', displayName: 'Claude Sonnet 4', id: 'anthropic/claude-sonnet-4-20250514', locked: false },
  { name: 'Claude Opus 4', displayName: 'Claude Opus 4', id: 'anthropic/claude-opus-4-20250514', locked: false },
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
