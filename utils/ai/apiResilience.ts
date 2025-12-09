/**
 * API Resilience Patterns
 *
 * Implementa padrões de resiliência para chamadas de API:
 * - Retry com exponential backoff
 * - Timeout configurável
 * - Rate limiting protection
 * - Circuit breaker pattern
 */

// Configurações padrão
const DEFAULT_TIMEOUT = 30000; // 30 segundos
const MAX_RETRIES = 3;
const BACKOFF_DELAYS = [1000, 2000, 4000]; // 1s, 2s, 4s
const CIRCUIT_BREAKER_THRESHOLD = 5; // Falhas consecutivas para abrir circuito
const CIRCUIT_BREAKER_TIMEOUT = 30000; // 30 segundos antes de tentar half-open
const RATE_LIMIT_PER_MINUTE = 60;
const RATE_LIMIT_WARNING_THRESHOLD = 50; // Avisar quando chegar a 50 requisições

// Estado do Circuit Breaker
type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

interface CircuitBreakerState {
  state: CircuitState;
  failureCount: number;
  lastFailureTime: number | null;
  successCount: number;
}

// Estado do Rate Limiter
interface RateLimiterState {
  requests: number[];
  queuedRequests: Array<() => Promise<any>>;
}

// Estado global
const circuitBreaker: CircuitBreakerState = {
  state: 'CLOSED',
  failureCount: 0,
  lastFailureTime: null,
  successCount: 0,
};

const rateLimiter: RateLimiterState = {
  requests: [],
  queuedRequests: [],
};

/**
 * Limpa requisições antigas do rate limiter (mais de 1 minuto)
 */
function cleanOldRequests(): void {
  const oneMinuteAgo = Date.now() - 60000;
  rateLimiter.requests = rateLimiter.requests.filter(time => time > oneMinuteAgo);
}

/**
 * Verifica se pode fazer uma nova requisição
 */
function canMakeRequest(): boolean {
  cleanOldRequests();
  return rateLimiter.requests.length < RATE_LIMIT_PER_MINUTE;
}

/**
 * Registra uma nova requisição
 */
function recordRequest(): void {
  rateLimiter.requests.push(Date.now());

  // Avisar quando próximo do limite
  if (rateLimiter.requests.length >= RATE_LIMIT_WARNING_THRESHOLD) {
    console.warn(
      `[Rate Limiter] Aproximando do limite: ${rateLimiter.requests.length}/${RATE_LIMIT_PER_MINUTE} requisições por minuto`
    );
  }
}

/**
 * Verifica estado do circuit breaker
 */
function checkCircuitBreaker(): void {
  if (circuitBreaker.state === 'OPEN') {
    const now = Date.now();
    const timeSinceLastFailure = circuitBreaker.lastFailureTime
      ? now - circuitBreaker.lastFailureTime
      : 0;

    // Transição para HALF_OPEN após timeout
    if (timeSinceLastFailure >= CIRCUIT_BREAKER_TIMEOUT) {
      circuitBreaker.state = 'HALF_OPEN';
      circuitBreaker.successCount = 0;
      console.log('[Circuit Breaker] Transicionando para HALF_OPEN');
    } else {
      throw new Error(
        `Circuit breaker está OPEN. Tente novamente em ${Math.ceil((CIRCUIT_BREAKER_TIMEOUT - timeSinceLastFailure) / 1000)}s`
      );
    }
  }
}

/**
 * Registra sucesso no circuit breaker
 */
function recordSuccess(): void {
  if (circuitBreaker.state === 'HALF_OPEN') {
    circuitBreaker.successCount++;
    // Fechar circuito após sucesso em HALF_OPEN
    if (circuitBreaker.successCount >= 1) {
      circuitBreaker.state = 'CLOSED';
      circuitBreaker.failureCount = 0;
      circuitBreaker.lastFailureTime = null;
      console.log('[Circuit Breaker] Circuito FECHADO após sucesso');
    }
  } else if (circuitBreaker.state === 'CLOSED') {
    // Reset contador de falhas em caso de sucesso
    circuitBreaker.failureCount = 0;
  }
}

/**
 * Registra falha no circuit breaker
 */
function recordFailure(): void {
  circuitBreaker.failureCount++;
  circuitBreaker.lastFailureTime = Date.now();

  if (circuitBreaker.failureCount >= CIRCUIT_BREAKER_THRESHOLD) {
    circuitBreaker.state = 'OPEN';
    console.error(
      `[Circuit Breaker] Circuito ABERTO após ${circuitBreaker.failureCount} falhas consecutivas`
    );
  }
}

/**
 * Verifica se o erro é recuperável (deve fazer retry)
 */
function isRetryableError(error: any): boolean {
  // Erros de rede
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return true;
  }

  // Erros HTTP 5xx
  if (error.status && error.status >= 500 && error.status < 600) {
    return true;
  }

  // Timeout
  if (error.name === 'AbortError' || error.message?.includes('timeout')) {
    return true;
  }

  return false;
}

/**
 * Sleep com Promise
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Executa fetch com timeout
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number = DEFAULT_TIMEOUT
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error(`Request timeout após ${timeout}ms`);
    }
    throw error;
  }
}

/**
 * Executa requisição com retry e exponential backoff
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  timeout: number = DEFAULT_TIMEOUT
): Promise<Response> {
  let lastError: any;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      // Primeira tentativa ou retry
      if (attempt > 0) {
        const delay = BACKOFF_DELAYS[attempt - 1];
        console.log(`[Retry] Tentativa ${attempt}/${MAX_RETRIES} após ${delay}ms`);
        await sleep(delay);
      }

      const response = await fetchWithTimeout(url, options, timeout);

      // Verificar se é erro HTTP 5xx (retryable)
      if (response.status >= 500 && response.status < 600) {
        lastError = { status: response.status, statusText: response.statusText };
        if (attempt < MAX_RETRIES) {
          console.warn(`[Retry] Erro ${response.status}, tentando novamente...`);
          continue;
        }
      }

      return response;
    } catch (error: any) {
      lastError = error;

      // Verificar se deve fazer retry
      if (!isRetryableError(error) || attempt >= MAX_RETRIES) {
        throw error;
      }

      console.warn(`[Retry] Erro recuperável, tentando novamente...`, error.message);
    }
  }

  throw lastError;
}

/**
 * Processa fila de requisições quando rate limit permite
 */
async function processQueue(): Promise<void> {
  while (rateLimiter.queuedRequests.length > 0 && canMakeRequest()) {
    const request = rateLimiter.queuedRequests.shift();
    if (request) {
      recordRequest();
      try {
        await request();
      } catch (error) {
        console.error('[Rate Limiter] Erro ao processar requisição da fila:', error);
      }
    }
  }
}

/**
 * Requisição resiliente com todos os padrões aplicados
 *
 * @param url URL da requisição
 * @param options Opções do fetch
 * @param timeout Timeout em ms (padrão: 30000)
 * @returns Response da requisição
 */
export async function resilientFetch(
  url: string,
  options: RequestInit = {},
  timeout: number = DEFAULT_TIMEOUT
): Promise<Response> {
  // 1. Circuit Breaker Check
  checkCircuitBreaker();

  // 2. Rate Limiting
  if (!canMakeRequest()) {
    console.warn('[Rate Limiter] Limite de requisições atingido, enfileirando...');

    return new Promise((resolve, reject) => {
      const queuedRequest = async () => {
        try {
          const result = await resilientFetch(url, options, timeout);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      };

      rateLimiter.queuedRequests.push(queuedRequest);

      // Processar fila após 1 minuto
      setTimeout(() => processQueue(), 60000);
    });
  }

  recordRequest();

  try {
    // 3. Retry com Exponential Backoff + Timeout
    const response = await fetchWithRetry(url, options, timeout);

    // 4. Registrar sucesso no Circuit Breaker
    recordSuccess();

    return response;
  } catch (error: any) {
    // 5. Registrar falha no Circuit Breaker
    recordFailure();

    throw error;
  }
}

/**
 * Obtém status atual do Circuit Breaker
 */
export function getCircuitBreakerStatus(): {
  state: CircuitState;
  failureCount: number;
  lastFailureTime: number | null;
} {
  return {
    state: circuitBreaker.state,
    failureCount: circuitBreaker.failureCount,
    lastFailureTime: circuitBreaker.lastFailureTime,
  };
}

/**
 * Obtém status atual do Rate Limiter
 */
export function getRateLimiterStatus(): {
  requestsInLastMinute: number;
  queuedRequests: number;
  availableSlots: number;
} {
  cleanOldRequests();
  return {
    requestsInLastMinute: rateLimiter.requests.length,
    queuedRequests: rateLimiter.queuedRequests.length,
    availableSlots: RATE_LIMIT_PER_MINUTE - rateLimiter.requests.length,
  };
}

/**
 * Reset manual do Circuit Breaker (útil para testes ou recovery manual)
 */
export function resetCircuitBreaker(): void {
  circuitBreaker.state = 'CLOSED';
  circuitBreaker.failureCount = 0;
  circuitBreaker.lastFailureTime = null;
  circuitBreaker.successCount = 0;
  console.log('[Circuit Breaker] Reset manual executado');
}

/**
 * Reset manual do Rate Limiter
 */
export function resetRateLimiter(): void {
  rateLimiter.requests = [];
  rateLimiter.queuedRequests = [];
  console.log('[Rate Limiter] Reset manual executado');
}
