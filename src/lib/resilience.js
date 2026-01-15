/**
 * 🛡️ RESILIENCE PATTERNS - NossoFlix
 * ====================================
 * Patterns de resiliência implementados para tornar o sistema robusto
 * 
 * Patterns incluídos:
 * - Retry com Backoff Exponencial
 * - Circuit Breaker
 * - Timeout
 * - Fallback
 * - Bulkhead (isolamento)
 */

// ============================================
// 1. RETRY COM BACKOFF EXPONENCIAL
// ============================================

/**
 * Executa uma função com retry automático e backoff exponencial
 * 
 * @example
 * const data = await withRetry(() => fetch('/api/data'), {
 *   maxRetries: 3,
 *   baseDelay: 1000,
 *   maxDelay: 10000
 * });
 */
export async function withRetry(fn, options = {}) {
    const {
        maxRetries = 3,
        baseDelay = 1000,
        maxDelay = 30000,
        shouldRetry = (error) => true,
        onRetry = () => { }
    } = options;

    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;

            if (attempt === maxRetries || !shouldRetry(error)) {
                throw error;
            }

            // Backoff exponencial com jitter
            const delay = Math.min(
                baseDelay * Math.pow(2, attempt) + Math.random() * 1000,
                maxDelay
            );

            console.log(`[Retry] Attempt ${attempt + 1}/${maxRetries} failed, retrying in ${Math.round(delay)}ms`);
            onRetry(attempt, error, delay);

            await sleep(delay);
        }
    }

    throw lastError;
}

// ============================================
// 2. CIRCUIT BREAKER
// ============================================

/**
 * Circuit Breaker Pattern
 * 
 * Estados:
 * - CLOSED: Funcionando normal
 * - OPEN: Bloqueando requests (falhou demais)
 * - HALF_OPEN: Testando se voltou
 * 
 * @example
 * const breaker = createCircuitBreaker({ threshold: 5, timeout: 30000 });
 * const data = await breaker.execute(() => fetch('/api'));
 */
export function createCircuitBreaker(options = {}) {
    const {
        threshold = 5,        // Falhas para abrir o circuito
        timeout = 30000,      // Tempo para tentar novamente
        halfOpenMax = 3,      // Requests de teste em half-open
        onStateChange = () => { }
    } = options;

    let state = 'CLOSED';
    let failures = 0;
    let successes = 0;
    let lastFailure = null;
    let halfOpenRequests = 0;

    function changeState(newState) {
        const oldState = state;
        state = newState;
        console.log(`[CircuitBreaker] ${oldState} → ${newState}`);
        onStateChange(newState, oldState);
    }

    return {
        get state() { return state; },
        get failures() { return failures; },

        async execute(fn) {
            // OPEN: Rejeita imediatamente
            if (state === 'OPEN') {
                // Verifica se timeout passou
                if (Date.now() - lastFailure >= timeout) {
                    changeState('HALF_OPEN');
                    halfOpenRequests = 0;
                } else {
                    throw new CircuitBreakerError('Circuit breaker is OPEN');
                }
            }

            // HALF_OPEN: Limita requests de teste
            if (state === 'HALF_OPEN' && halfOpenRequests >= halfOpenMax) {
                throw new CircuitBreakerError('Circuit breaker is testing, please wait');
            }

            if (state === 'HALF_OPEN') {
                halfOpenRequests++;
            }

            try {
                const result = await fn();

                // Sucesso!
                if (state === 'HALF_OPEN') {
                    successes++;
                    if (successes >= halfOpenMax) {
                        changeState('CLOSED');
                        failures = 0;
                        successes = 0;
                    }
                } else {
                    failures = Math.max(0, failures - 1); // Decay de falhas
                }

                return result;

            } catch (error) {
                failures++;
                lastFailure = Date.now();

                if (state === 'HALF_OPEN') {
                    changeState('OPEN');
                } else if (failures >= threshold) {
                    changeState('OPEN');
                }

                throw error;
            }
        },

        reset() {
            changeState('CLOSED');
            failures = 0;
            successes = 0;
            halfOpenRequests = 0;
        },

        getStatus() {
            return {
                state,
                failures,
                successes,
                lastFailure: lastFailure ? new Date(lastFailure).toISOString() : null
            };
        }
    };
}

export class CircuitBreakerError extends Error {
    constructor(message) {
        super(message);
        this.name = 'CircuitBreakerError';
        this.isCircuitBreakerError = true;
    }
}

// ============================================
// 3. TIMEOUT WRAPPER
// ============================================

/**
 * Executa uma função com timeout
 * 
 * @example
 * const data = await withTimeout(() => fetch('/api'), 5000);
 */
export async function withTimeout(fn, timeoutMs, timeoutError = 'Operation timed out') {
    return Promise.race([
        fn(),
        new Promise((_, reject) =>
            setTimeout(() => reject(new TimeoutError(timeoutError)), timeoutMs)
        )
    ]);
}

export class TimeoutError extends Error {
    constructor(message) {
        super(message);
        this.name = 'TimeoutError';
        this.isTimeoutError = true;
    }
}

// ============================================
// 4. FALLBACK WRAPPER
// ============================================

/**
 * Executa uma função com fallback em caso de erro
 * 
 * @example
 * const data = await withFallback(
 *   () => fetch('/api'),
 *   () => getCachedData(),
 *   { defaultValue: [] }
 * );
 */
export async function withFallback(fn, fallbackFn, options = {}) {
    const { defaultValue, onFallback = () => { } } = options;

    try {
        return await fn();
    } catch (error) {
        console.warn('[Fallback] Primary failed, using fallback:', error.message);
        onFallback(error);

        try {
            if (fallbackFn) {
                return await fallbackFn();
            }
        } catch (fallbackError) {
            console.warn('[Fallback] Fallback also failed:', fallbackError.message);
        }

        if (defaultValue !== undefined) {
            return defaultValue;
        }

        throw error;
    }
}

// ============================================
// 5. BULKHEAD (ISOLAMENTO)
// ============================================

/**
 * Limita o número de execuções simultâneas (semáforo)
 * 
 * @example
 * const dbPool = createBulkhead(10); // máximo 10 queries simultâneas
 * await dbPool.execute(() => query('SELECT ...'));
 */
export function createBulkhead(maxConcurrent = 10) {
    let running = 0;
    const queue = [];

    function tryNext() {
        if (queue.length === 0 || running >= maxConcurrent) return;

        running++;
        const { fn, resolve, reject } = queue.shift();

        fn()
            .then(resolve)
            .catch(reject)
            .finally(() => {
                running--;
                tryNext();
            });
    }

    return {
        get running() { return running; },
        get queued() { return queue.length; },

        execute(fn) {
            return new Promise((resolve, reject) => {
                queue.push({ fn, resolve, reject });
                tryNext();
            });
        },

        getStatus() {
            return { running, queued: queue.length, maxConcurrent };
        }
    };
}

// ============================================
// 6. COMBINED: RESILIENT CALL
// ============================================

/**
 * Combina todos os patterns em uma chamada resiliente
 * 
 * @example
 * const resilientFetch = createResilientCall({
 *   timeout: 5000,
 *   retries: 3,
 *   circuitBreaker: true,
 *   fallback: () => cachedData
 * });
 * 
 * const data = await resilientFetch(() => fetch('/api'));
 */
export function createResilientCall(options = {}) {
    const {
        timeout = 10000,
        retries = 3,
        retryDelay = 1000,
        circuitBreaker = true,
        circuitThreshold = 5,
        circuitTimeout = 30000,
        fallback = null,
        defaultValue = undefined
    } = options;

    const breaker = circuitBreaker
        ? createCircuitBreaker({ threshold: circuitThreshold, timeout: circuitTimeout })
        : null;

    return async function resilientCall(fn, operationFallback = null) {
        const wrappedFn = async () => {
            // 1. Timeout
            return withTimeout(fn, timeout);
        };

        const retryableFn = async () => {
            // 2. Retry
            return withRetry(wrappedFn, {
                maxRetries: retries,
                baseDelay: retryDelay
            });
        };

        const protectedFn = breaker
            ? () => breaker.execute(retryableFn)
            : retryableFn;

        // 3. Fallback + Circuit Breaker
        return withFallback(
            protectedFn,
            operationFallback || fallback,
            { defaultValue }
        );
    };
}

// ============================================
// HELPERS
// ============================================

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// EXPORT SINGLETON INSTANCES
// ============================================

// Circuit breaker global para Supabase
export const supabaseBreaker = createCircuitBreaker({
    threshold: 5,
    timeout: 30000,
    onStateChange: (newState) => {
        console.log(`🔌 Supabase Circuit Breaker: ${newState}`);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('circuit-breaker-change', {
                detail: { service: 'supabase', state: newState }
            }));
        }
    }
});

// Pool de conexões para limitar requests
export const requestPool = createBulkhead(20);

// Chamada resiliente pré-configurada
export const resilientCall = createResilientCall({
    timeout: 8000,
    retries: 2,
    circuitBreaker: false, // Usa o supabaseBreaker separado
    defaultValue: null
});

// ============================================
// USAGE EXAMPLES
// ============================================

/*
// Exemplo 1: Fetch com retry
const data = await withRetry(
  () => fetch('/api/data').then(r => r.json()),
  { maxRetries: 3 }
);

// Exemplo 2: Fetch com timeout
const data = await withTimeout(
  () => fetch('/api/data').then(r => r.json()),
  5000
);

// Exemplo 3: Fetch com circuit breaker
const data = await supabaseBreaker.execute(
  () => fetch('/api/data').then(r => r.json())
);

// Exemplo 4: Fetch com fallback
const data = await withFallback(
  () => fetch('/api/data').then(r => r.json()),
  () => localStorage.getItem('cached_data'),
  { defaultValue: [] }
);

// Exemplo 5: Tudo junto
const data = await resilientCall(
  () => fetch('/api/data').then(r => r.json()),
  () => getCachedData() // fallback específico
);
*/
