# 🔥 NossoFlix - Chaos Engineering Setup

## Quick Start

### 1. Iniciar Observability Stack (Local)

```bash
cd c:\Users\igorp\Documents\caos\nossoflix
docker-compose -f docker-compose.observability.yml up -d
```

**URLs Disponíveis:**
- Grafana: http://localhost:3001 (admin/nossoflix123)
- Prometheus: http://localhost:9090
- Jaeger: http://localhost:16686
- Pushgateway: http://localhost:9091

---

### 2. Rodar o NossoFlix em Dev

```bash
npm run dev
```

**Para ativar o Chaos Panel:**
- Acesse: http://localhost:5173?chaos_admin=true
- O painel aparecerá no canto inferior direito 🔥

---

### 3. Fazer a Demo

1. **Abrir NossoFlix**: http://localhost:5173?chaos_admin=true
2. **Abrir Grafana**: http://localhost:3001/d/nossoflix-main
3. **Gerar tráfego**: Navegar pelo site, criar/listar sites
4. **Injetar Chaos**: Usar o painel para:
   - ⏱️ **Latency**: Adicionar 3 segundos de delay
   - 💥 **Error**: 30% de falhas nas queries
   - 📡 **Offline**: Simular Supabase indisponível
5. **Observar métricas** no Grafana em tempo real!
6. **ABORT ALL** para recuperar

---

## Chaos Experiments Disponíveis

| Experimento | O que faz | Impacto |
|-------------|-----------|---------|
| **Latency Injection** | Adiciona delay nas queries | Site fica lento |
| **Error Injection** | Força erros aleatórios | Erros intermitentes |
| **Offline Mode** | Bloqueia todas as queries | Tudo falha |

---

## Métricas Exportadas

```
nossoflix_requests_total          # Total de requests
nossoflix_requests_failed_total   # Requests falhadas
nossoflix_error_rate              # Taxa de erro (%)
nossoflix_request_duration_ms_avg # Latência média
nossoflix_request_duration_ms_p99 # Latência P99
nossoflix_chaos_latency_enabled   # Chaos latency ativo (0/1)
nossoflix_chaos_error_enabled     # Chaos error ativo (0/1)
nossoflix_chaos_offline_enabled   # Chaos offline ativo (0/1)
nossoflix_chaos_errors_injected_total # Total de erros injetados
```

---

## Alertas Configurados

| Alerta | Condição | Severidade |
|--------|----------|------------|
| HighErrorRate | error_rate > 5% | ⚠️ Warning |
| CriticalErrorRate | error_rate > 20% | 🔴 Critical |
| HighLatency | p99 > 3000ms | ⚠️ Warning |
| ChaosExperimentActive | chaos ativo | ℹ️ Info |
| OfflineModeActive | offline ativo | 🔴 Critical |

---

## Usando via URL Params

Você pode ativar chaos via URL (útil para demos):

```
# Ativar latência de 3 segundos
https://nossoflix.com.br?chaos_latency=3000

# Ativar 50% de erros
https://nossoflix.com.br?chaos_error=50

# Simular offline
https://nossoflix.com.br?chaos_offline=true

# Tudo junto
https://nossoflix.com.br?chaos_admin=true&chaos_latency=2000&chaos_error=30
```

---

## Deploy em Produção (Vercel)

Para usar em produção, adicione no Vercel:

```bash
# Environment Variables
VITE_PUSHGATEWAY_URL=https://your-pushgateway.example.com

# Para Grafana Cloud (opcional)
VITE_GRAFANA_OTLP_ENDPOINT=https://otlp-gateway-prod-us-central-0.grafana.net/otlp
VITE_GRAFANA_OTLP_TOKEN=your-token-here
```

---

## Funções Instrumentadas

As seguintes funções do Supabase estão instrumentadas com chaos:

- ✅ `getSiteBySlug()` - Carrega site público
- ✅ `getMySites()` - Lista sites do usuário
- [ ] `createSite()` - Criar site
- [ ] `updateSite()` - Atualizar site
- [ ] `signIn()` - Login
- [ ] `signUp()` - Registro

Para adicionar mais, use o wrapper `withChaos`:

```javascript
import { withChaos } from './chaos';

// ANTES
const result = await supabase.from('table').select();

// DEPOIS
const result = await withChaos(
  () => supabase.from('table').select(), 
  'getTable'
);
```

---

## Console Commands (Debug)

No console do browser:

```javascript
// Ver métricas
nossoflixMetrics.log()

// Métricas em JSON
nossoflixMetrics.get()

// Prometheus format
nossoflixMetrics.prometheus()

// Controlar chaos
import { enableChaos, disableChaos } from './lib/chaos'
enableChaos('latency', { ms: 5000 })
disableChaos('latency')
```

---

## Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│  NOSSOFLIX.COM.BR                                               │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐         │
│  │  React App  │───▶│ Chaos.js    │───▶│  Supabase   │         │
│  │             │    │ Wrapper     │    │  (Backend)  │         │
│  └─────────────┘    └──────┬──────┘    └─────────────┘         │
│                            │                                    │
│                            ▼                                    │
│                     ┌─────────────┐                            │
│                     │  Metrics.js │───── PUSH ────┐            │
│                     └─────────────┘               │            │
└────────────────────────────────────────────────────────────────┘
                                                    │
                                    ┌───────────────▼────────────┐
                                    │      OBSERVABILITY         │
                                    ├────────────────────────────┤
                                    │  ┌─────────────┐           │
                                    │  │ Pushgateway │           │
                                    │  └──────┬──────┘           │
                                    │         │                  │
                                    │  ┌──────▼──────┐           │
                                    │  │ Prometheus  │           │
                                    │  └──────┬──────┘           │
                                    │         │                  │
                                    │  ┌──────▼──────┐           │
                                    │  │  Grafana    │           │
                                    │  │ Dashboard   │           │
                                    │  └─────────────┘           │
                                    └────────────────────────────┘
```

---

## Próximos Passos

1. [ ] Configurar Grafana Cloud para produção
2. [ ] Adicionar tracing com OpenTelemetry
3. [ ] Instrumentar mais funções do Supabase
4. [ ] Criar alertas no PagerDuty/Slack
