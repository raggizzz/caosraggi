/**
 * 🎬 NOSSOFLIX BACKEND - CHAOS ENGINEERING PROFISSIONAL
 * ======================================================
 * 
 * Chaos Engineering de VERDADE:
 * - Experimentos REALISTAS, CONTROLÁVEIS e REVERSÍVEIS
 * - Degradação progressiva, não destruição
 * - Métricas que fazem sentido (p95, p99, GC, CPU)
 * - Sistema sobrevive aos testes
 */

const express = require('express');
const promClient = require('prom-client');
const cors = require('cors');

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

const PORT = process.env.PORT || 4000;

// ============================================
// 📦 IN-MEMORY DATABASE
// ============================================

const DB = {
    sites: [
        { id: 1, slug: 'igor-leticia', title: 'Igor & Letícia', user_id: 1, is_published: true, views: 1542, created_at: '2024-01-15' },
        { id: 2, slug: 'joao-maria', title: 'João & Maria', user_id: 2, is_published: true, views: 876, created_at: '2024-02-20' },
        { id: 3, slug: 'pedro-ana', title: 'Pedro & Ana', user_id: 3, is_published: false, views: 0, created_at: '2024-03-10' },
        { id: 4, slug: 'lucas-julia', title: 'Lucas & Julia', user_id: 1, is_published: true, views: 2103, created_at: '2024-04-05' },
    ],
    users: [
        { id: 1, email: 'igor@nossoflix.com', name: 'Igor', plan: 'pro', created_at: '2024-01-01' },
        { id: 2, email: 'joao@email.com', name: 'João', plan: 'free', created_at: '2024-02-15' },
        { id: 3, email: 'pedro@email.com', name: 'Pedro', plan: 'basic', created_at: '2024-03-01' },
    ],
    analytics: [],
    sessions: new Map(),
};

// ============================================
// 📊 PROMETHEUS METRICS
// ============================================

promClient.collectDefaultMetrics({ prefix: 'nossoflix_' });

// HTTP Metrics
const httpDuration = new promClient.Histogram({
    name: 'nossoflix_http_request_duration_seconds',
    help: 'HTTP request duration',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]
});

const httpTotal = new promClient.Counter({
    name: 'nossoflix_http_requests_total',
    help: 'Total HTTP requests',
    labelNames: ['method', 'route', 'status_code']
});

const httpActive = new promClient.Gauge({
    name: 'nossoflix_http_requests_active',
    help: 'Active requests'
});

// Chaos Metrics - Detalhadas
const chaosGauge = new promClient.Gauge({
    name: 'nossoflix_chaos_experiment_active',
    help: 'Chaos active (0/1)',
    labelNames: ['type']
});

const chaosLatencyInjected = new promClient.Histogram({
    name: 'nossoflix_chaos_latency_injected_seconds',
    help: 'Latency injected distribution',
    buckets: [0.1, 0.25, 0.5, 1, 2, 3, 5, 10]
});

const chaosLatencyAffected = new promClient.Counter({
    name: 'nossoflix_chaos_latency_requests_affected_total',
    help: 'Requests affected by latency'
});

const chaosErrorsInjected = new promClient.Counter({
    name: 'nossoflix_chaos_errors_injected_total',
    help: 'Errors injected',
    labelNames: ['status_code']
});

const chaosMemoryAllocated = new promClient.Gauge({
    name: 'nossoflix_chaos_memory_allocated_mb',
    help: 'Memory allocated by chaos (MB)'
});

const chaosCpuLoad = new promClient.Gauge({
    name: 'nossoflix_chaos_cpu_load_percent',
    help: 'CPU load from chaos (%)'
});

// SLO Metrics
const sloAvailability = new promClient.Gauge({ name: 'nossoflix_slo_availability_percent', help: 'Availability' });
const sloErrorBudget = new promClient.Gauge({ name: 'nossoflix_slo_error_budget_remaining', help: 'Error budget' });

// Circuit Breaker
const circuitState = new promClient.Gauge({ name: 'nossoflix_circuit_breaker_state', help: 'CB state' });
const circuitFailures = new promClient.Gauge({ name: 'nossoflix_circuit_breaker_failures', help: 'CB failures' });

// Memory
const memoryUsage = new promClient.Gauge({ name: 'nossoflix_memory_usage_bytes', help: 'Heap used' });
const gcPressure = new promClient.Gauge({ name: 'nossoflix_gc_pressure_percent', help: 'GC pressure indicator' });

// ============================================
// 🔥 CHAOS STATE - PROFISSIONAL
// ============================================

const chaos = {
    // Latency: probabilístico, com jitter, por rota
    latency: {
        enabled: false,
        baseDelayMs: 2000,      // Delay base
        jitterMs: 500,          // Variação (+/- jitter)
        probability: 30,        // % de requests afetadas
        affectedRoutes: [],     // Rotas específicas (vazio = todas)
        stats: { affected: 0, skipped: 0 }
    },

    // Error: HTTP codes variados, probabilístico
    error: {
        enabled: false,
        probability: 20,        // % de requests que falham
        statusCodes: [500, 502, 503, 504],  // Códigos variados
        affectedRoutes: [],     // Rotas específicas
        stats: { injected: 0, skipped: 0 }
    },

    // CPU: controlável, start/stop real, proporcional
    cpu: {
        enabled: false,
        targetLoad: 50,         // % de CPU target (0-100)
        intervalId: null,       // UMA única instância
        stats: { cycles: 0 }
    },

    // Memory: pressure controlada, reversível
    memory: {
        enabled: false,
        targetMB: 100,          // Limite máximo
        currentMB: 0,           // Atual alocado
        allocations: [],        // Arrays alocados
        intervalId: null,       // Para crescimento gradual
        stats: { allocations: 0, freed: 0 }
    }
};

const slo = { total: 0, failed: 0, target: 99.9 };
const cb = { state: 'CLOSED', failures: 0, threshold: 10 };

// ============================================
// 🔧 CHAOS ENGINES - IMPLEMENTAÇÃO PROFISSIONAL
// ============================================

/**
 * 1️⃣ LATENCY ENGINE
 * - Probabilístico (não afeta 100%)
 * - Delay variável com jitter (simula cauda longa)
 * - Escopo por rota
 */
function shouldApplyLatency(route) {
    if (!chaos.latency.enabled) return false;

    // Verificar escopo de rota
    if (chaos.latency.affectedRoutes.length > 0 &&
        !chaos.latency.affectedRoutes.includes(route)) {
        return false;
    }

    // Probabilidade
    return Math.random() * 100 < chaos.latency.probability;
}

function calculateLatency() {
    // Delay base + jitter aleatório (simula variação real)
    const jitter = (Math.random() * 2 - 1) * chaos.latency.jitterMs;
    const delay = chaos.latency.baseDelayMs + jitter;

    // 10% chance de cauda longa (p99 muito maior)
    if (Math.random() < 0.1) {
        return delay * (2 + Math.random() * 3); // 2x-5x maior
    }

    return Math.max(0, delay);
}

/**
 * 2️⃣ ERROR ENGINE
 * - HTTP codes variados (não só 500)
 * - Probabilístico
 * - Simula falha de dependência externa
 */
function shouldApplyError(route) {
    if (!chaos.error.enabled) return false;

    if (chaos.error.affectedRoutes.length > 0 &&
        !chaos.error.affectedRoutes.includes(route)) {
        return false;
    }

    return Math.random() * 100 < chaos.error.probability;
}

function getErrorResponse() {
    const codes = chaos.error.statusCodes;
    const code = codes[Math.floor(Math.random() * codes.length)];

    const messages = {
        500: 'Internal Server Error - Chaos simulating bug',
        502: 'Bad Gateway - Upstream service unavailable',
        503: 'Service Unavailable - Database connection failed',
        504: 'Gateway Timeout - Upstream service timeout'
    };

    return {
        code,
        message: messages[code] || 'Chaos Error',
        retryAfter: code === 503 ? 5 : null
    };
}

/**
 * 3️⃣ CPU STRESS ENGINE
 * - UMA instância apenas
 * - Controlável (% de CPU)
 * - Start/Stop confiável
 * - Não bloqueia completamente
 */
function startCpuStress() {
    if (chaos.cpu.intervalId) return; // Já rodando

    const targetLoad = chaos.cpu.targetLoad;
    const workTime = targetLoad; // ms de trabalho por 100ms
    const idleTime = 100 - workTime;

    chaos.cpu.intervalId = setInterval(() => {
        const start = Date.now();
        // Trabalho proporcional ao target
        while (Date.now() - start < workTime) {
            Math.random() * Math.random();
        }
        chaos.cpu.stats.cycles++;
        chaosCpuLoad.set(targetLoad);
    }, 100);

    console.log(`🔥 CPU Stress: Started at ${targetLoad}% load`);
}

function stopCpuStress() {
    if (chaos.cpu.intervalId) {
        clearInterval(chaos.cpu.intervalId);
        chaos.cpu.intervalId = null;
        chaosCpuLoad.set(0);
        console.log('🔥 CPU Stress: Stopped');
    }
}

/**
 * 4️⃣ MEMORY PRESSURE ENGINE
 * - Crescimento gradual (não instantâneo)
 * - Limite máximo (não OOM)
 * - Liberação ao desligar
 * - Simula GC pressure
 */
function startMemoryPressure() {
    if (chaos.memory.intervalId) return;

    const targetMB = chaos.memory.targetMB;

    chaos.memory.intervalId = setInterval(() => {
        if (chaos.memory.currentMB < targetMB) {
            // Aloca 5MB por vez (gradual)
            const chunkSize = 5 * 1024 * 1024; // 5MB
            const chunk = Buffer.alloc(chunkSize);
            chunk.fill('x'); // Força alocação real
            chaos.memory.allocations.push(chunk);
            chaos.memory.currentMB += 5;
            chaos.memory.stats.allocations++;

            chaosMemoryAllocated.set(chaos.memory.currentMB);

            // Simula GC pressure (quanto mais memória, mais pressure)
            const pressure = (chaos.memory.currentMB / targetMB) * 100;
            gcPressure.set(pressure);

            console.log(`🔥 Memory: ${chaos.memory.currentMB}MB / ${targetMB}MB (GC pressure: ${pressure.toFixed(0)}%)`);
        } else {
            // Atingiu limite - mantém estável
            console.log(`🔥 Memory: Limit reached (${targetMB}MB)`);
        }
    }, 500); // Cresce 10MB/s
}

function stopMemoryPressure() {
    if (chaos.memory.intervalId) {
        clearInterval(chaos.memory.intervalId);
        chaos.memory.intervalId = null;
    }

    // Libera memória
    const freed = chaos.memory.allocations.length * 5;
    chaos.memory.allocations = [];
    chaos.memory.currentMB = 0;
    chaos.memory.stats.freed += freed;

    chaosMemoryAllocated.set(0);
    gcPressure.set(0);

    // Sugere GC
    if (global.gc) {
        global.gc();
        console.log('🔥 Memory: Freed and GC triggered');
    } else {
        console.log(`🔥 Memory: Freed ${freed}MB (GC will collect)`);
    }
}

// ============================================
// 🔧 HELPERS
// ============================================

const sleep = ms => new Promise(r => setTimeout(r, ms));

function updateSLO() {
    const total = Math.max(1, slo.total);
    const avail = ((total - slo.failed) / total) * 100;
    const budgetUsed = ((100 - avail) / (100 - slo.target)) * 100;
    sloAvailability.set(Math.min(100, Math.max(0, avail)));
    sloErrorBudget.set(Math.min(100, Math.max(0, 100 - budgetUsed)));
}

function updateCB(success) {
    if (success) {
        cb.failures = Math.max(0, cb.failures - 1);
        if (cb.state === 'HALF-OPEN' && cb.failures === 0) cb.state = 'CLOSED';
    } else {
        cb.failures++;
        if (cb.failures >= cb.threshold && cb.state === 'CLOSED') {
            cb.state = 'OPEN';
            console.log('🔌 Circuit Breaker: OPENED');
            setTimeout(() => {
                cb.state = 'HALF-OPEN';
                cb.failures = Math.floor(cb.failures / 2);
                console.log('🔌 Circuit Breaker: HALF-OPEN');
            }, 30000);
        }
    }
    circuitState.set(cb.state === 'CLOSED' ? 0 : cb.state === 'HALF-OPEN' ? 1 : 2);
    circuitFailures.set(cb.failures);
}

setInterval(() => {
    memoryUsage.set(process.memoryUsage().heapUsed);
    updateSLO();
}, 1000);

// ============================================
// 🔥 CHAOS MIDDLEWARE
// ============================================

app.use(async (req, res, next) => {
    // Skip internal endpoints
    if (req.path.startsWith('/chaos') || req.path === '/health' ||
        req.path === '/metrics' || req.path.startsWith('/slo') ||
        req.path.startsWith('/circuit')) {
        return next();
    }

    const start = Date.now();
    const route = req.path.split('/')[2] || 'root';

    slo.total++;
    httpActive.inc();

    try {
        // Circuit Breaker
        if (cb.state === 'OPEN') {
            slo.failed++;
            updateCB(false);
            httpActive.dec();
            return res.status(503).json({
                error: 'Service Unavailable',
                reason: 'Circuit breaker is OPEN',
                retryAfter: 30
            });
        }

        // CHAOS: Latency (probabilístico, com jitter)
        if (shouldApplyLatency(route)) {
            const delay = calculateLatency();
            await sleep(delay);

            chaos.latency.stats.affected++;
            chaosLatencyAffected.inc();
            chaosLatencyInjected.observe(delay / 1000);
        } else if (chaos.latency.enabled) {
            chaos.latency.stats.skipped++;
        }

        // CHAOS: Error (probabilístico, HTTP codes variados)
        if (shouldApplyError(route)) {
            const err = getErrorResponse();
            chaos.error.stats.injected++;
            chaosErrorsInjected.labels(err.code.toString()).inc();
            slo.failed++;
            updateCB(false);
            httpActive.dec();

            const duration = (Date.now() - start) / 1000;
            httpDuration.labels(req.method, route, err.code).observe(duration);
            httpTotal.labels(req.method, route, err.code).inc();

            const response = { error: err.message, chaos: true };
            if (err.retryAfter) {
                res.set('Retry-After', err.retryAfter);
                response.retryAfter = err.retryAfter;
            }

            return res.status(err.code).json(response);
        } else if (chaos.error.enabled) {
            chaos.error.stats.skipped++;
        }

        // Continue to route handler
        res.on('finish', () => {
            const duration = (Date.now() - start) / 1000;
            httpDuration.labels(req.method, route, res.statusCode).observe(duration);
            httpTotal.labels(req.method, route, res.statusCode).inc();
            httpActive.dec();

            if (res.statusCode >= 500) {
                slo.failed++;
                updateCB(false);
            } else {
                updateCB(true);
            }
        });

        next();

    } catch (error) {
        const duration = (Date.now() - start) / 1000;
        slo.failed++;
        updateCB(false);
        httpDuration.labels(req.method, route, 500).observe(duration);
        httpTotal.labels(req.method, route, 500).inc();
        httpActive.dec();

        res.status(500).json({ error: error.message });
    }
});

// ============================================
// 📡 API ENDPOINTS - NOSSOFLIX
// ============================================

// Sites CRUD
app.get('/api/sites', (req, res) => {
    const { user_id, is_published, slug } = req.query;
    let sites = [...DB.sites];
    if (user_id) sites = sites.filter(s => s.user_id === parseInt(user_id));
    if (is_published !== undefined) sites = sites.filter(s => s.is_published === (is_published === 'true'));
    if (slug) sites = sites.filter(s => s.slug === slug);
    res.json(sites);
});

app.get('/api/sites/:id', (req, res) => {
    const site = DB.sites.find(s => s.id === parseInt(req.params.id));
    if (!site) return res.status(404).json({ error: 'Site not found' });
    site.views++;
    res.json(site);
});

app.post('/api/sites', (req, res) => {
    const { title, slug, user_id } = req.body;
    const newSite = { id: DB.sites.length + 1, title, slug, user_id, is_published: false, views: 0, created_at: new Date().toISOString() };
    DB.sites.push(newSite);
    res.status(201).json(newSite);
});

app.put('/api/sites/:id', (req, res) => {
    const site = DB.sites.find(s => s.id === parseInt(req.params.id));
    if (!site) return res.status(404).json({ error: 'Site not found' });
    Object.assign(site, req.body);
    res.json(site);
});

app.delete('/api/sites/:id', (req, res) => {
    const idx = DB.sites.findIndex(s => s.id === parseInt(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Site not found' });
    DB.sites.splice(idx, 1);
    res.json({ deleted: true });
});

// Users
app.get('/api/users', (req, res) => res.json(DB.users));
app.get('/api/users/:id', (req, res) => {
    const user = DB.users.find(u => u.id === parseInt(req.params.id));
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
});

// Auth
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = DB.users.find(u => u.email === email);
    if (user && password === 'demo123') {
        const token = `token_${Date.now()}_${user.id}`;
        DB.sessions.set(token, { user_id: user.id, created: Date.now() });
        res.json({ token, user });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

app.get('/api/auth/session', (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    const session = DB.sessions.get(token);
    if (session) {
        const user = DB.users.find(u => u.id === session.user_id);
        res.json({ user });
    } else {
        res.status(401).json({ error: 'No session' });
    }
});

// Analytics
app.post('/api/analytics', (req, res) => {
    DB.analytics.push({ ...req.body, timestamp: Date.now() });
    res.json({ recorded: true });
});

app.get('/api/analytics', (req, res) => {
    res.json({
        totalViews: DB.sites.reduce((sum, s) => sum + s.views, 0),
        totalSites: DB.sites.length,
        publishedSites: DB.sites.filter(s => s.is_published).length,
        totalUsers: DB.users.length,
        recentEvents: DB.analytics.slice(-10)
    });
});

// ============================================
// 🔥 CHAOS CONTROL ENDPOINTS
// ============================================

// LATENCY - Configuração completa
app.post('/chaos/latency', (req, res) => {
    const { enabled, baseDelayMs = 2000, jitterMs = 500, probability = 30, routes = [] } = req.body || {};

    chaos.latency.enabled = !!enabled;
    if (enabled) {
        chaos.latency.baseDelayMs = baseDelayMs;
        chaos.latency.jitterMs = jitterMs;
        chaos.latency.probability = probability;
        chaos.latency.affectedRoutes = routes;
        chaos.latency.stats = { affected: 0, skipped: 0 };
    }

    chaosGauge.labels('latency').set(enabled ? 1 : 0);
    console.log(`🔥 Latency: ${enabled ? `ON (${baseDelayMs}ms ±${jitterMs}ms, ${probability}% prob)` : 'OFF'}`);

    res.json({ success: true, config: chaos.latency });
});

// ERROR - Configuração completa
app.post('/chaos/error', (req, res) => {
    const { enabled, probability = 20, statusCodes = [500, 502, 503, 504], routes = [] } = req.body || {};

    chaos.error.enabled = !!enabled;
    if (enabled) {
        chaos.error.probability = probability;
        chaos.error.statusCodes = statusCodes;
        chaos.error.affectedRoutes = routes;
        chaos.error.stats = { injected: 0, skipped: 0 };
    }

    chaosGauge.labels('error').set(enabled ? 1 : 0);
    console.log(`🔥 Error: ${enabled ? `ON (${probability}%, codes: ${statusCodes})` : 'OFF'}`);

    res.json({ success: true, config: chaos.error });
});

// CPU - Start/Stop real
app.post('/chaos/cpu', (req, res) => {
    const { enabled, targetLoad = 50 } = req.body || {};

    chaos.cpu.enabled = !!enabled;
    chaos.cpu.targetLoad = Math.min(90, Math.max(10, targetLoad)); // 10-90%

    if (enabled) {
        startCpuStress();
    } else {
        stopCpuStress();
    }

    chaosGauge.labels('cpu').set(enabled ? 1 : 0);

    res.json({
        success: true,
        config: { enabled: chaos.cpu.enabled, targetLoad: chaos.cpu.targetLoad },
        stats: chaos.cpu.stats
    });
});

// MEMORY - Pressure controlada
app.post('/chaos/memory', (req, res) => {
    const { enabled, targetMB = 100 } = req.body || {};

    chaos.memory.enabled = !!enabled;
    chaos.memory.targetMB = Math.min(500, Math.max(10, targetMB)); // 10-500MB

    if (enabled) {
        startMemoryPressure();
    } else {
        stopMemoryPressure();
    }

    chaosGauge.labels('memory').set(enabled ? 1 : 0);

    res.json({
        success: true,
        config: { enabled: chaos.memory.enabled, targetMB: chaos.memory.targetMB, currentMB: chaos.memory.currentMB },
        stats: chaos.memory.stats
    });
});

// RESET - Para tudo com segurança
app.post('/chaos/reset', (req, res) => {
    // Stop all
    chaos.latency.enabled = false;
    chaos.error.enabled = false;
    chaos.cpu.enabled = false;
    chaos.memory.enabled = false;

    stopCpuStress();
    stopMemoryPressure();

    // Reset circuit breaker
    cb.state = 'CLOSED';
    cb.failures = 0;

    // Reset gauges
    ['latency', 'error', 'cpu', 'memory'].forEach(t => chaosGauge.labels(t).set(0));
    circuitState.set(0);
    circuitFailures.set(0);
    chaosCpuLoad.set(0);
    chaosMemoryAllocated.set(0);
    gcPressure.set(0);

    console.log('🔥 All chaos experiments STOPPED - System stable');

    res.json({
        success: true,
        message: 'All experiments stopped safely',
        stats: {
            latency: chaos.latency.stats,
            error: chaos.error.stats,
            cpu: chaos.cpu.stats,
            memory: chaos.memory.stats
        }
    });
});

// STATUS - Estado detalhado
app.get('/chaos/status', (req, res) => {
    res.json({
        latency: {
            enabled: chaos.latency.enabled,
            config: {
                baseDelayMs: chaos.latency.baseDelayMs,
                jitterMs: chaos.latency.jitterMs,
                probability: chaos.latency.probability,
                affectedRoutes: chaos.latency.affectedRoutes
            },
            stats: chaos.latency.stats
        },
        error: {
            enabled: chaos.error.enabled,
            config: {
                probability: chaos.error.probability,
                statusCodes: chaos.error.statusCodes,
                affectedRoutes: chaos.error.affectedRoutes
            },
            stats: chaos.error.stats
        },
        cpu: {
            enabled: chaos.cpu.enabled,
            config: { targetLoad: chaos.cpu.targetLoad },
            stats: chaos.cpu.stats
        },
        memory: {
            enabled: chaos.memory.enabled,
            config: { targetMB: chaos.memory.targetMB, currentMB: chaos.memory.currentMB },
            stats: chaos.memory.stats
        }
    });
});

// ============================================
// 📊 STATUS ENDPOINTS
// ============================================

app.get('/health', (req, res) => res.json({
    status: 'healthy',
    uptime: process.uptime(),
    chaos: {
        latency: chaos.latency.enabled,
        error: chaos.error.enabled,
        cpu: chaos.cpu.enabled,
        memory: chaos.memory.enabled
    }
}));

app.get('/slo/status', (req, res) => {
    const total = Math.max(1, slo.total);
    const avail = ((total - slo.failed) / total) * 100;
    const budgetUsed = ((100 - avail) / (100 - slo.target)) * 100;

    res.json({
        target: slo.target,
        current: {
            availability: avail.toFixed(2),
            errorBudgetRemaining: Math.max(0, 100 - budgetUsed).toFixed(2)
        },
        counters: { total: slo.total, failed: slo.failed }
    });
});

app.get('/circuit/status', (req, res) => res.json({
    state: cb.state,
    failures: cb.failures,
    threshold: cb.threshold
}));

app.get('/metrics', async (req, res) => {
    updateSLO();
    res.set('Content-Type', promClient.register.contentType);
    res.end(await promClient.register.metrics());
});

// ============================================
// 🚀 START
// ============================================

// Initialize
sloAvailability.set(100);
sloErrorBudget.set(100);
circuitState.set(0);
circuitFailures.set(0);
memoryUsage.set(0);
gcPressure.set(0);
chaosCpuLoad.set(0);
chaosMemoryAllocated.set(0);
['latency', 'error', 'cpu', 'memory'].forEach(t => chaosGauge.labels(t).set(0));

app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════════════════════╗
║                                                                           ║
║   🎬 NOSSOFLIX - CHAOS ENGINEERING PROFISSIONAL                          ║
║                                                                           ║
║   API:      http://localhost:${PORT}                                        ║
║   Health:   http://localhost:${PORT}/health                                 ║
║   Metrics:  http://localhost:${PORT}/metrics                                ║
║                                                                           ║
║   🔥 Chaos Experiments (Profissionais):                                  ║
║                                                                           ║
║   POST /chaos/latency   - Probabilístico, jitter, por rota               ║
║   POST /chaos/error     - HTTP codes variados (500,502,503,504)          ║
║   POST /chaos/cpu       - Stress controlável e reversível                ║
║   POST /chaos/memory    - Pressure gradual com limite                    ║
║   POST /chaos/reset     - Para tudo com segurança                        ║
║                                                                           ║
║   📦 Database: ${DB.sites.length} sites, ${DB.users.length} users                                       ║
║                                                                           ║
╚═══════════════════════════════════════════════════════════════════════════╝
    `);
});
