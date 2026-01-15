# 📊 Plano de Observabilidade - NossoFlix

## Situação Atual

O NossoFlix é um app React + Supabase com:
- **Frontend**: React + Vite (hospedado na Vercel)
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Domínio**: nossoflix.com.br

---

## Opções de Observabilidade

### Opção 1: Vercel Analytics + Supabase Dashboard (Mais Simples)

**Já disponível sem configuração adicional:**

| Serviço | URL | O que mostra |
|---------|-----|--------------|
| Vercel Analytics | [vercel.com/dashboard](https://vercel.com/dashboard) | Page views, Core Web Vitals, errors |
| Supabase Dashboard | [supabase.com/dashboard](https://supabase.com/dashboard) | Database queries, Auth events, API calls |

**Como acessar:**
1. Faça login no Vercel com sua conta
2. Selecione o projeto NossoFlix
3. Vá em "Analytics" → veja métricas de performance

---

### Opção 2: OpenTelemetry no Frontend (Métricas do Browser)

**Adicionar ao `src/main.jsx`:**

```javascript
// npm install @opentelemetry/api @opentelemetry/sdk-trace-web
// npm install @opentelemetry/exporter-trace-otlp-http
// npm install @opentelemetry/instrumentation-fetch

import { WebTracerProvider } from '@opentelemetry/sdk-trace-web';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { FetchInstrumentation } from '@opentelemetry/instrumentation-fetch';
import { SimpleSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

const provider = new WebTracerProvider({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: 'nossoflix-web',
  }),
});

// Exporta para um coletor (precisa de backend ou Grafana Cloud)
const exporter = new OTLPTraceExporter({
  url: 'https://your-collector.example.com/v1/traces',
});

provider.addSpanProcessor(new SimpleSpanProcessor(exporter));
provider.register();

// Instrumenta automaticamente fetch() calls
registerInstrumentations({
  instrumentations: [new FetchInstrumentation()],
});
```

**Limitação**: Precisa de um coletor backend (Grafana Cloud, Jaeger, etc.)

---

### Opção 3: Supabase Edge Functions com Tracing (Recomendado para Produção)

**Criar uma Edge Function instrumentada:**

```typescript
// supabase/functions/tracked-api/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }

serve(async (req) => {
  const start = Date.now()
  const traceId = crypto.randomUUID()
  
  try {
    // Sua lógica aqui
    const result = await processRequest(req)
    
    // Log estruturado (aparece no Supabase Dashboard)
    console.log(JSON.stringify({
      trace_id: traceId,
      duration_ms: Date.now() - start,
      status: 'success',
      path: new URL(req.url).pathname,
      method: req.method
    }))
    
    return new Response(JSON.stringify(result), { headers })
  } catch (error) {
    console.log(JSON.stringify({
      trace_id: traceId,
      duration_ms: Date.now() - start,
      status: 'error',
      error: error.message
    }))
    
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 500, 
      headers 
    })
  }
})
```

---

### Opção 4: Grafana Cloud Free Tier (Para seu próprio Grafana)

**1. Criar conta gratuita:**
- Acesse [grafana.com/products/cloud](https://grafana.com/products/cloud/)
- Free tier: 10k traces/mês, 10k métricas, 50GB logs

**2. Configurar no Vercel:**
```bash
# Em Environment Variables do Vercel
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp-gateway-prod-us-central-0.grafana.net/otlp
OTEL_EXPORTER_OTLP_HEADERS=Authorization=Basic <api-key>
```

**3. Dashboard no seu Grafana Cloud:**
- Traces de cada página visitada
- Latência de chamadas ao Supabase
- Erros de frontend

---

## Plano de Implementação

### Fase 1: Básico (Agora - 10 min)
- [x] Usar Vercel Analytics (já disponível)
- [x] Usar Supabase Dashboard (já disponível)

### Fase 2: Métricas Custom (30 min)
- [ ] Adicionar eventos de analytics no código
- [ ] Track: page views, user actions, errors

```javascript
// src/lib/analytics.js
export function trackEvent(name, properties = {}) {
  // Para Vercel Analytics
  if (window.va) {
    window.va('event', { name, ...properties })
  }
  
  // Log estruturado
  console.log(JSON.stringify({
    event: name,
    ...properties,
    timestamp: new Date().toISOString()
  }))
}

// Uso:
// trackEvent('site_created', { template: 'netflix', plan: 'PRO' })
// trackEvent('video_played', { card_id: 123 })
```

### Fase 3: Tracing Completo (2h)
- [ ] Configurar Grafana Cloud
- [ ] Instrumentar frontend com OpenTelemetry
- [ ] Criar dashboard de observabilidade

---

## Métricas Importantes para NossoFlix

| Métrica | O que medir | Por que importa |
|---------|-------------|-----------------|
| **Time to First Paint** | Quanto tempo para primeira renderização | UX |
| **Supabase Query Time** | Latência das queries | Performance |
| **Auth Success Rate** | % de logins bem-sucedidos | Conversão |
| **Site Creation Rate** | Quantos sites criados/dia | Negócio |
| **Error Rate** | % de erros no frontend | Qualidade |
| **Page Views** | Páginas mais visitadas | Produto |

---

## Links Úteis

- [Vercel Analytics Docs](https://vercel.com/docs/analytics)
- [Supabase Logs](https://supabase.com/docs/guides/logs)
- [OpenTelemetry JS](https://opentelemetry.io/docs/instrumentation/js/)
- [Grafana Cloud Free](https://grafana.com/products/cloud/)

---

**Próximo passo**: Qual fase você quer implementar agora?
