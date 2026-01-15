/**
 * 📊 METRICS EXPORTER - NossoFlix
 * ================================
 * Sends metrics to Prometheus Pushgateway for collection
 * 
 * Usage:
 *   import { startMetricsExport } from './metrics';
 *   startMetricsExport(); // Call once on app init
 */

import { getPrometheusMetrics, chaosMetrics, chaosState } from './chaos';

// Configuration
const PUSHGATEWAY_URL = import.meta.env.VITE_PUSHGATEWAY_URL || 'http://localhost:9093';
const JOB_NAME = 'nossoflix';
const INSTANCE = typeof window !== 'undefined' ? window.location.hostname : 'local';
const EXPORT_INTERVAL = 5000; // 5 seconds

let exportInterval = null;

/**
 * Start exporting metrics to Pushgateway
 */
export function startMetricsExport() {
    if (exportInterval) {
        console.warn('[Metrics] Export already running');
        return;
    }

    console.log(`📊 [Metrics] Starting export to ${PUSHGATEWAY_URL}`);

    // Export immediately
    exportMetrics();

    // Then every 5 seconds
    exportInterval = setInterval(exportMetrics, EXPORT_INTERVAL);
}

/**
 * Stop exporting metrics
 */
export function stopMetricsExport() {
    if (exportInterval) {
        clearInterval(exportInterval);
        exportInterval = null;
        console.log('[Metrics] Export stopped');
    }
}

/**
 * Export metrics once
 */
async function exportMetrics() {
    try {
        const metrics = getPrometheusMetrics();

        const response = await fetch(
            `${PUSHGATEWAY_URL}/metrics/job/${JOB_NAME}/instance/${INSTANCE}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain',
                },
                body: metrics,
            }
        );

        if (!response.ok) {
            console.warn(`[Metrics] Failed to push: ${response.status}`);
        }
    } catch (error) {
        // Silently fail - pushgateway might not be running
        // This is expected in production without local observability
    }
}

/**
 * Get current metrics as JSON (for debugging)
 */
export function getMetricsJson() {
    return {
        timestamp: new Date().toISOString(),
        requests: {
            total: chaosMetrics.totalRequests,
            failed: chaosMetrics.failedRequests,
            errorRate: chaosMetrics.totalRequests > 0
                ? (chaosMetrics.failedRequests / chaosMetrics.totalRequests * 100).toFixed(2)
                : 0,
        },
        latency: {
            last: chaosMetrics.lastRequestDuration,
            avg: chaosMetrics.requestDurations.length > 0
                ? Math.round(chaosMetrics.requestDurations.reduce((a, b) => a + b) / chaosMetrics.requestDurations.length)
                : 0,
            p99: chaosMetrics.requestDurations.length > 0
                ? Math.round(chaosMetrics.requestDurations.sort((a, b) => a - b)[Math.floor(chaosMetrics.requestDurations.length * 0.99)])
                : 0,
        },
        chaos: {
            latency: chaosState.latency,
            error: chaosState.error,
            offline: chaosState.offline,
            errorsInjected: chaosMetrics.chaosErrorsInjected,
            totalLatencyAdded: chaosMetrics.artificialLatencyTotal,
        }
    };
}

/**
 * Log metrics to console (for debugging)
 */
export function logMetrics() {
    const metrics = getMetricsJson();
    console.table({
        'Total Requests': metrics.requests.total,
        'Failed Requests': metrics.requests.failed,
        'Error Rate': `${metrics.requests.errorRate}%`,
        'Avg Latency': `${metrics.latency.avg}ms`,
        'P99 Latency': `${metrics.latency.p99}ms`,
        'Chaos Active': Object.values(chaosState).some(s => s.enabled) ? '🔥 YES' : '✅ NO',
    });
}

// Export for window access (debugging in browser console)
if (typeof window !== 'undefined') {
    window.nossoflixMetrics = {
        get: getMetricsJson,
        log: logMetrics,
        prometheus: getPrometheusMetrics,
        startExport: startMetricsExport,
        stopExport: stopMetricsExport,
    };
}
