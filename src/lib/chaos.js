/**
 * 🔥 CHAOS ENGINEERING - NossoFlix
 * ================================
 * Wrapper para injetar falhas controladas nas chamadas ao Supabase
 * 
 * Uso:
 *   import { withChaos, chaosState, enableChaos } from './chaos';
 *   
 *   // Ativar chaos
 *   enableChaos('latency', { ms: 3000 });
 *   enableChaos('error', { rate: 30 });
 *   
 *   // Usar em qualquer função async
 *   const result = await withChaos(() => supabase.from('sites').select(), 'getSites');
 */

// ============================================
// CHAOS STATE - Controla os experimentos ativos
// ============================================
export const chaosState = {
    latency: {
        enabled: false,
        ms: 0,
        startTime: null
    },
    error: {
        enabled: false,
        rate: 0, // 0-100%
        startTime: null
    },
    offline: {
        enabled: false,
        startTime: null
    },
    slowdb: {
        enabled: false,
        factor: 1, // multiplier for response time
        startTime: null
    }
};

// Métricas coletadas
export const chaosMetrics = {
    totalRequests: 0,
    failedRequests: 0,
    artificialLatencyTotal: 0,
    chaosErrorsInjected: 0,
    lastRequestDuration: 0,
    requestDurations: [], // últimos 100
    errorLog: [] // últimos 50 erros
};

// ============================================
// CHAOS CONTROL FUNCTIONS
// ============================================

/**
 * Ativar um tipo de chaos
 */
export function enableChaos(type, config = {}) {
    if (!chaosState[type]) {
        console.error(`[Chaos] Tipo desconhecido: ${type}`);
        return false;
    }

    chaosState[type] = {
        ...chaosState[type],
        ...config,
        enabled: true,
        startTime: Date.now()
    };

    console.log(`🔥 [Chaos] ${type.toUpperCase()} ENABLED`, config);
    logChaosEvent('enabled', type, config);
    return true;
}

/**
 * Desativar um tipo de chaos
 */
export function disableChaos(type) {
    if (!chaosState[type]) return false;

    const duration = chaosState[type].startTime
        ? Math.round((Date.now() - chaosState[type].startTime) / 1000)
        : 0;

    chaosState[type].enabled = false;
    chaosState[type].startTime = null;

    console.log(`✓ [Chaos] ${type.toUpperCase()} DISABLED (ran for ${duration}s)`);
    logChaosEvent('disabled', type, { duration });
    return true;
}

/**
 * Desativar todo chaos
 */
export function disableAllChaos() {
    Object.keys(chaosState).forEach(type => disableChaos(type));
    console.log('✓ [Chaos] ALL EXPERIMENTS STOPPED');
}

/**
 * Obter status atual
 */
export function getChaosStatus() {
    const active = Object.entries(chaosState)
        .filter(([, state]) => state.enabled)
        .map(([type, state]) => ({
            type,
            ...state,
            runningFor: state.startTime ? Math.round((Date.now() - state.startTime) / 1000) : 0
        }));

    return {
        isActive: active.length > 0,
        activeCount: active.length,
        experiments: active,
        metrics: { ...chaosMetrics }
    };
}

// ============================================
// MAIN CHAOS WRAPPER
// ============================================

/**
 * Wrapper que adiciona chaos a qualquer operação async
 * 
 * @param {Function} operation - Função async a executar
 * @param {string} label - Nome da operação (para traces)
 * @returns {Promise} - Resultado da operação
 */
export async function withChaos(operation, label = 'unknown') {
    const startTime = performance.now();
    chaosMetrics.totalRequests++;

    // Criar span para tracing (se disponível)
    const span = createSpan(label);

    try {
        // 1. Check if offline mode
        if (chaosState.offline.enabled) {
            span?.setAttribute('chaos.offline', true);
            throw new ChaosError('Network failure (simulated)', 'offline');
        }

        // 2. Inject artificial latency
        if (chaosState.latency.enabled && chaosState.latency.ms > 0) {
            const delay = chaosState.latency.ms;
            span?.setAttribute('chaos.latency_ms', delay);
            await sleep(delay);
            chaosMetrics.artificialLatencyTotal += delay;
        }

        // 3. Random error injection
        if (chaosState.error.enabled) {
            const shouldFail = Math.random() * 100 < chaosState.error.rate;
            if (shouldFail) {
                span?.setAttribute('chaos.error_injected', true);
                chaosMetrics.chaosErrorsInjected++;
                throw new ChaosError(`Database error (simulated, ${chaosState.error.rate}% rate)`, 'error');
            }
        }

        // 4. Execute the real operation
        const result = await operation();

        // Record success
        const duration = performance.now() - startTime;
        recordDuration(duration);
        span?.setAttribute('duration_ms', Math.round(duration));
        span?.setStatus?.({ code: 'OK' });

        return result;

    } catch (error) {
        // Record failure
        chaosMetrics.failedRequests++;
        const duration = performance.now() - startTime;
        recordDuration(duration);

        // Log error
        logError(label, error);

        span?.setAttribute('error', true);
        span?.setAttribute('error.message', error.message);
        span?.setStatus?.({ code: 'ERROR', message: error.message });

        throw error;

    } finally {
        span?.end?.();
    }
}

// ============================================
// CHAOS ERROR CLASS
// ============================================

export class ChaosError extends Error {
    constructor(message, type) {
        super(`🔥 CHAOS: ${message}`);
        this.name = 'ChaosError';
        this.chaosType = type;
        this.isChaosFault = true;
    }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function recordDuration(duration) {
    chaosMetrics.lastRequestDuration = Math.round(duration);
    chaosMetrics.requestDurations.push(duration);
    if (chaosMetrics.requestDurations.length > 100) {
        chaosMetrics.requestDurations.shift();
    }
}

function logError(label, error) {
    chaosMetrics.errorLog.unshift({
        label,
        message: error.message,
        isChaos: error.isChaosFault || false,
        timestamp: new Date().toISOString()
    });
    if (chaosMetrics.errorLog.length > 50) {
        chaosMetrics.errorLog.pop();
    }
}

function logChaosEvent(action, type, config) {
    const event = {
        action,
        type,
        config,
        timestamp: new Date().toISOString()
    };

    // Dispatch custom event for UI updates
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('chaos-event', { detail: event }));
    }
}

// ============================================
// TRACING (OpenTelemetry-compatible stubs)
// ============================================

let tracer = null;

export function setTracer(t) {
    tracer = t;
}

function createSpan(name) {
    if (tracer) {
        return tracer.startSpan(`nossoflix.${name}`);
    }
    // Stub span for when tracing is not configured
    return {
        setAttribute: () => { },
        setStatus: () => { },
        end: () => { }
    };
}

// ============================================
// URL-BASED CHAOS ACTIVATION (for demos)
// ============================================

export function initChaosFromURL() {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);

    // ?chaos_latency=2000
    if (params.has('chaos_latency')) {
        enableChaos('latency', { ms: parseInt(params.get('chaos_latency')) });
    }

    // ?chaos_error=30
    if (params.has('chaos_error')) {
        enableChaos('error', { rate: parseInt(params.get('chaos_error')) });
    }

    // ?chaos_offline=true
    if (params.get('chaos_offline') === 'true') {
        enableChaos('offline');
    }
}

// ============================================
// METRICS EXPORT (Prometheus format)
// ============================================

export function getPrometheusMetrics() {
    const { totalRequests, failedRequests, artificialLatencyTotal, chaosErrorsInjected, requestDurations } = chaosMetrics;

    const avgDuration = requestDurations.length > 0
        ? requestDurations.reduce((a, b) => a + b, 0) / requestDurations.length
        : 0;

    const p99Duration = requestDurations.length > 0
        ? requestDurations.sort((a, b) => a - b)[Math.floor(requestDurations.length * 0.99)]
        : 0;

    return `
# HELP nossoflix_requests_total Total number of requests
# TYPE nossoflix_requests_total counter
nossoflix_requests_total ${totalRequests}

# HELP nossoflix_requests_failed_total Total number of failed requests
# TYPE nossoflix_requests_failed_total counter
nossoflix_requests_failed_total ${failedRequests}

# HELP nossoflix_chaos_errors_injected_total Total chaos errors injected
# TYPE nossoflix_chaos_errors_injected_total counter
nossoflix_chaos_errors_injected_total ${chaosErrorsInjected}

# HELP nossoflix_artificial_latency_ms_total Total artificial latency added
# TYPE nossoflix_artificial_latency_ms_total counter
nossoflix_artificial_latency_ms_total ${artificialLatencyTotal}

# HELP nossoflix_request_duration_ms_avg Average request duration
# TYPE nossoflix_request_duration_ms_avg gauge
nossoflix_request_duration_ms_avg ${Math.round(avgDuration)}

# HELP nossoflix_request_duration_ms_p99 P99 request duration
# TYPE nossoflix_request_duration_ms_p99 gauge
nossoflix_request_duration_ms_p99 ${Math.round(p99Duration)}

# HELP nossoflix_chaos_latency_enabled Whether latency chaos is enabled
# TYPE nossoflix_chaos_latency_enabled gauge
nossoflix_chaos_latency_enabled ${chaosState.latency.enabled ? 1 : 0}

# HELP nossoflix_chaos_error_enabled Whether error chaos is enabled
# TYPE nossoflix_chaos_error_enabled gauge
nossoflix_chaos_error_enabled ${chaosState.error.enabled ? 1 : 0}

# HELP nossoflix_chaos_offline_enabled Whether offline chaos is enabled
# TYPE nossoflix_chaos_offline_enabled gauge
nossoflix_chaos_offline_enabled ${chaosState.offline.enabled ? 1 : 0}

# HELP nossoflix_error_rate Current error rate percentage
# TYPE nossoflix_error_rate gauge
nossoflix_error_rate ${totalRequests > 0 ? (failedRequests / totalRequests * 100).toFixed(2) : 0}
`.trim();
}

// Auto-initialize from URL params
if (typeof window !== 'undefined') {
    initChaosFromURL();
}
