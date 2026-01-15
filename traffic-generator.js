/**
 * 🚀 TRAFFIC GENERATOR - NossoFlix Backend
 * =========================================
 * Gera tráfego real para o backend standalone
 * Simula usuários navegando pelo NossoFlix
 */

const API_URL = process.env.API_URL || 'http://localhost:4000';

// Estatísticas
const stats = { total: 0, success: 0, errors: 0, latencies: [] };

async function callEndpoint(name, method, path, body = null) {
    const start = Date.now();

    try {
        const options = { method, headers: { 'Content-Type': 'application/json' } };
        if (body) options.body = JSON.stringify(body);

        const response = await fetch(`${API_URL}${path}`, options);
        const latency = Date.now() - start;

        stats.total++;
        stats.latencies.push(latency);

        if (response.ok) {
            stats.success++;
            console.log(`✅ ${name}: ${response.status} (${latency}ms)`);
        } else {
            stats.errors++;
            console.log(`❌ ${name}: ${response.status} (${latency}ms)`);
        }

    } catch (error) {
        stats.total++;
        stats.errors++;
        console.log(`💥 ${name}: ${error.message}`);
    }
}

async function runCycle() {
    console.log('\n📊 --- Traffic Cycle ---');

    // List all sites
    await callEndpoint('List Sites', 'GET', '/api/sites');

    // Get published sites
    await callEndpoint('Published Sites', 'GET', '/api/sites?is_published=true');

    // Get specific site
    await callEndpoint('Get Site 1', 'GET', '/api/sites/1');
    await callEndpoint('Get Site 2', 'GET', '/api/sites/2');

    // List users
    await callEndpoint('List Users', 'GET', '/api/users');

    // Get user profile
    await callEndpoint('Get User 1', 'GET', '/api/users/1');

    // Auth - login
    await callEndpoint('Login', 'POST', '/api/auth/login', {
        email: 'igor@nossoflix.com',
        password: 'demo123'
    });

    // Check session
    await callEndpoint('Check Session', 'GET', '/api/auth/session');

    // Analytics
    await callEndpoint('Track Event', 'POST', '/api/analytics', {
        event: 'page_view',
        page: '/igor-leticia'
    });

    // Get analytics
    await callEndpoint('Get Analytics', 'GET', '/api/analytics');

    // Small delay between requests
    await new Promise(r => setTimeout(r, 50));
}

function printStats() {
    const avgLatency = stats.latencies.length > 0
        ? Math.round(stats.latencies.reduce((a, b) => a + b) / stats.latencies.length)
        : 0;
    const errorRate = stats.total > 0
        ? ((stats.errors / stats.total) * 100).toFixed(1)
        : 0;

    console.log(`
╔════════════════════════════════════════╗
║         📊 TRAFFIC STATS               ║
╠════════════════════════════════════════╣
║  Total Requests:  ${String(stats.total).padEnd(18)}  ║
║  Success:         ${String(stats.success).padEnd(18)}  ║
║  Errors:          ${String(stats.errors).padEnd(18)}  ║
║  Error Rate:      ${String(errorRate + '%').padEnd(18)}  ║
║  Avg Latency:     ${String(avgLatency + 'ms').padEnd(18)}  ║
╚════════════════════════════════════════╝
    `);
}

async function main() {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🚀 NOSSOFLIX TRAFFIC GENERATOR                             ║
║                                                               ║
║   Target: ${API_URL.padEnd(45)}  ║
║                                                               ║
║   Endpoints: /api/sites, /api/users, /api/auth, /api/analytics║
║                                                               ║
║   Press Ctrl+C to stop                                        ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
    `);

    // Continuous traffic
    while (true) {
        await runCycle();
        printStats();
        await new Promise(r => setTimeout(r, 2000));
    }
}

main().catch(console.error);
