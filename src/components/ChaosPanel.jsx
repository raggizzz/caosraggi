/**
 * 🔥 CHAOS CONTROL PANEL - NossoFlix
 * ===================================
 * Visual panel to control chaos experiments in real-time
 * 
 * Access: Add ?chaos_admin=true to URL or be logged in as admin
 */

import { useState, useEffect, useCallback } from 'react';
import {
    chaosState,
    chaosMetrics,
    enableChaos,
    disableChaos,
    disableAllChaos,
    getChaosStatus,
    getPrometheusMetrics
} from '../lib/chaos';

// Inline styles for the panel
const styles = {
    overlay: {
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 99999,
        fontFamily: "'Inter', -apple-system, sans-serif",
    },
    toggleBtn: {
        width: '60px',
        height: '60px',
        borderRadius: '50%',
        border: 'none',
        background: 'linear-gradient(135deg, #ff4444 0%, #ff8800 100%)',
        color: 'white',
        fontSize: '24px',
        cursor: 'pointer',
        boxShadow: '0 4px 20px rgba(255, 68, 68, 0.4)',
        transition: 'all 0.3s ease',
    },
    panel: {
        position: 'fixed',
        bottom: '90px',
        right: '20px',
        width: '380px',
        background: 'linear-gradient(180deg, #1a1a2e 0%, #16213e 100%)',
        borderRadius: '16px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        border: '1px solid rgba(255,255,255,0.1)',
        overflow: 'hidden',
    },
    header: {
        padding: '16px 20px',
        background: 'linear-gradient(135deg, #ff4444 0%, #ff8800 100%)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        color: 'white',
        fontSize: '18px',
        fontWeight: '700',
        margin: 0,
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },
    abortBtn: {
        padding: '8px 16px',
        background: 'rgba(255,255,255,0.2)',
        border: '2px solid white',
        borderRadius: '8px',
        color: 'white',
        fontWeight: '600',
        cursor: 'pointer',
        fontSize: '12px',
    },
    content: {
        padding: '16px',
        color: 'white',
    },
    section: {
        marginBottom: '20px',
    },
    sectionTitle: {
        fontSize: '14px',
        fontWeight: '600',
        marginBottom: '12px',
        color: '#aaa',
        textTransform: 'uppercase',
        letterSpacing: '1px',
    },
    experimentCard: {
        background: 'rgba(255,255,255,0.05)',
        borderRadius: '12px',
        padding: '16px',
        marginBottom: '12px',
        border: '1px solid rgba(255,255,255,0.1)',
    },
    experimentCardActive: {
        background: 'rgba(255,68,68,0.15)',
        border: '1px solid rgba(255,68,68,0.5)',
        boxShadow: '0 0 20px rgba(255,68,68,0.2)',
    },
    experimentHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '12px',
    },
    experimentName: {
        fontSize: '16px',
        fontWeight: '600',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
    },
    badge: {
        fontSize: '10px',
        padding: '4px 8px',
        borderRadius: '12px',
        background: 'rgba(255,255,255,0.1)',
        color: '#888',
    },
    badgeActive: {
        background: '#ff4444',
        color: 'white',
        animation: 'pulse 1s ease-in-out infinite',
    },
    slider: {
        width: '100%',
        height: '6px',
        borderRadius: '3px',
        appearance: 'none',
        background: 'rgba(255,255,255,0.1)',
        marginBottom: '8px',
    },
    sliderValue: {
        fontSize: '24px',
        fontWeight: '700',
        fontFamily: "'JetBrains Mono', monospace",
        color: '#58a6ff',
    },
    btn: {
        width: '100%',
        padding: '12px',
        border: 'none',
        borderRadius: '8px',
        fontWeight: '600',
        cursor: 'pointer',
        fontSize: '14px',
        transition: 'all 0.2s ease',
    },
    btnPrimary: {
        background: 'linear-gradient(135deg, #1f6feb 0%, #58a6ff 100%)',
        color: 'white',
    },
    btnDanger: {
        background: 'linear-gradient(135deg, #ff4444 0%, #ff6666 100%)',
        color: 'white',
    },
    metricsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '12px',
    },
    metricCard: {
        background: 'rgba(255,255,255,0.05)',
        borderRadius: '8px',
        padding: '12px',
        textAlign: 'center',
    },
    metricValue: {
        fontSize: '24px',
        fontWeight: '700',
        fontFamily: "'JetBrains Mono', monospace",
    },
    metricLabel: {
        fontSize: '11px',
        color: '#888',
        marginTop: '4px',
    },
};

// Add keyframes for animations
const styleSheet = document.createElement('style');
styleSheet.textContent = `
    @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
    }
    @keyframes glow {
        0%, 100% { box-shadow: 0 0 5px rgba(255,68,68,0.4); }
        50% { box-shadow: 0 0 25px rgba(255,68,68,0.8); }
    }
`;
document.head.appendChild(styleSheet);

export default function ChaosPanel() {
    const [isOpen, setIsOpen] = useState(false);
    const [status, setStatus] = useState(getChaosStatus());
    const [latencyMs, setLatencyMs] = useState(2000);
    const [errorRate, setErrorRate] = useState(30);

    // Update status every second
    useEffect(() => {
        const interval = setInterval(() => {
            setStatus(getChaosStatus());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // Listen for chaos events
    useEffect(() => {
        const handler = () => setStatus(getChaosStatus());
        window.addEventListener('chaos-event', handler);
        return () => window.removeEventListener('chaos-event', handler);
    }, []);

    const toggleLatency = useCallback(() => {
        if (chaosState.latency.enabled) {
            disableChaos('latency');
        } else {
            enableChaos('latency', { ms: latencyMs });
        }
    }, [latencyMs]);

    const toggleError = useCallback(() => {
        if (chaosState.error.enabled) {
            disableChaos('error');
        } else {
            enableChaos('error', { rate: errorRate });
        }
    }, [errorRate]);

    const toggleOffline = useCallback(() => {
        if (chaosState.offline.enabled) {
            disableChaos('offline');
        } else {
            enableChaos('offline');
        }
    }, []);

    const handleAbortAll = () => {
        disableAllChaos();
    };

    const metrics = status.metrics;
    const errorRateCalc = metrics.totalRequests > 0
        ? ((metrics.failedRequests / metrics.totalRequests) * 100).toFixed(1)
        : '0.0';

    return (
        <div style={styles.overlay}>
            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    ...styles.toggleBtn,
                    animation: status.isActive ? 'glow 1s ease-in-out infinite' : 'none',
                }}
            >
                🔥
            </button>

            {/* Panel */}
            {isOpen && (
                <div style={styles.panel}>
                    {/* Header */}
                    <div style={styles.header}>
                        <h2 style={styles.title}>
                            🔥 Chaos Panel
                            {status.isActive && (
                                <span style={{ fontSize: '12px', opacity: 0.8 }}>
                                    ({status.activeCount} active)
                                </span>
                            )}
                        </h2>
                        <button
                            onClick={handleAbortAll}
                            style={{
                                ...styles.abortBtn,
                                opacity: status.isActive ? 1 : 0.5,
                            }}
                        >
                            ⚠️ ABORT ALL
                        </button>
                    </div>

                    <div style={styles.content}>
                        {/* Metrics */}
                        <div style={styles.section}>
                            <h3 style={styles.sectionTitle}>📊 Metrics</h3>
                            <div style={styles.metricsGrid}>
                                <div style={styles.metricCard}>
                                    <div style={{ ...styles.metricValue, color: '#58a6ff' }}>
                                        {metrics.totalRequests}
                                    </div>
                                    <div style={styles.metricLabel}>Total Requests</div>
                                </div>
                                <div style={styles.metricCard}>
                                    <div style={{
                                        ...styles.metricValue,
                                        color: parseFloat(errorRateCalc) > 5 ? '#ff4444' : '#3fb950'
                                    }}>
                                        {errorRateCalc}%
                                    </div>
                                    <div style={styles.metricLabel}>Error Rate</div>
                                </div>
                                <div style={styles.metricCard}>
                                    <div style={{ ...styles.metricValue, color: '#d29922' }}>
                                        {metrics.lastRequestDuration}ms
                                    </div>
                                    <div style={styles.metricLabel}>Last Duration</div>
                                </div>
                                <div style={styles.metricCard}>
                                    <div style={{ ...styles.metricValue, color: '#f85149' }}>
                                        {metrics.chaosErrorsInjected}
                                    </div>
                                    <div style={styles.metricLabel}>Chaos Errors</div>
                                </div>
                            </div>
                        </div>

                        {/* Experiments */}
                        <div style={styles.section}>
                            <h3 style={styles.sectionTitle}>🧪 Experiments</h3>

                            {/* Latency */}
                            <div style={{
                                ...styles.experimentCard,
                                ...(chaosState.latency.enabled ? styles.experimentCardActive : {})
                            }}>
                                <div style={styles.experimentHeader}>
                                    <span style={styles.experimentName}>
                                        ⏱️ Latency Injection
                                    </span>
                                    <span style={{
                                        ...styles.badge,
                                        ...(chaosState.latency.enabled ? styles.badgeActive : {})
                                    }}>
                                        {chaosState.latency.enabled ? 'RUNNING' : 'READY'}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="100"
                                    max="10000"
                                    value={latencyMs}
                                    onChange={(e) => setLatencyMs(parseInt(e.target.value))}
                                    style={styles.slider}
                                    disabled={chaosState.latency.enabled}
                                />
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                    <span style={styles.sliderValue}>{latencyMs}ms</span>
                                    <span style={{ color: '#888', fontSize: '12px' }}>delay</span>
                                </div>
                                <button
                                    onClick={toggleLatency}
                                    style={{
                                        ...styles.btn,
                                        ...(chaosState.latency.enabled ? styles.btnDanger : styles.btnPrimary)
                                    }}
                                >
                                    {chaosState.latency.enabled ? '⏹️ STOP' : '▶️ INJECT'}
                                </button>
                            </div>

                            {/* Error */}
                            <div style={{
                                ...styles.experimentCard,
                                ...(chaosState.error.enabled ? styles.experimentCardActive : {})
                            }}>
                                <div style={styles.experimentHeader}>
                                    <span style={styles.experimentName}>
                                        💥 Error Injection
                                    </span>
                                    <span style={{
                                        ...styles.badge,
                                        ...(chaosState.error.enabled ? styles.badgeActive : {})
                                    }}>
                                        {chaosState.error.enabled ? 'RUNNING' : 'READY'}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="5"
                                    max="100"
                                    value={errorRate}
                                    onChange={(e) => setErrorRate(parseInt(e.target.value))}
                                    style={styles.slider}
                                    disabled={chaosState.error.enabled}
                                />
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                    <span style={styles.sliderValue}>{errorRate}%</span>
                                    <span style={{ color: '#888', fontSize: '12px' }}>failure rate</span>
                                </div>
                                <button
                                    onClick={toggleError}
                                    style={{
                                        ...styles.btn,
                                        ...(chaosState.error.enabled ? styles.btnDanger : styles.btnPrimary)
                                    }}
                                >
                                    {chaosState.error.enabled ? '⏹️ STOP' : '▶️ INJECT'}
                                </button>
                            </div>

                            {/* Offline */}
                            <div style={{
                                ...styles.experimentCard,
                                ...(chaosState.offline.enabled ? styles.experimentCardActive : {})
                            }}>
                                <div style={styles.experimentHeader}>
                                    <span style={styles.experimentName}>
                                        📡 Network Failure
                                    </span>
                                    <span style={{
                                        ...styles.badge,
                                        ...(chaosState.offline.enabled ? styles.badgeActive : {})
                                    }}>
                                        {chaosState.offline.enabled ? 'RUNNING' : 'READY'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '13px', color: '#888', marginBottom: '12px' }}>
                                    Simulates complete database unavailability
                                </p>
                                <button
                                    onClick={toggleOffline}
                                    style={{
                                        ...styles.btn,
                                        ...(chaosState.offline.enabled ? styles.btnDanger : styles.btnPrimary)
                                    }}
                                >
                                    {chaosState.offline.enabled ? '⏹️ RESTORE' : '🔌 DISCONNECT'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
