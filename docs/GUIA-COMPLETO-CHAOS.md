# 🎓 GUIA COMPLETO DE CHAOS ENGINEERING
## Do Básico ao Avançado - Com Soluções

> **"Chaos Engineering é a disciplina de experimentar em um sistema para construir confiança na capacidade do sistema de suportar condições turbulentas em produção."** - Principles of Chaos Engineering

---

## 📚 ÍNDICE

1. [Fundamentos](#1-fundamentos)
2. [Tipos de Falhas](#2-tipos-de-falhas)
3. [Experimentos de Chaos](#3-experimentos-de-chaos)
4. [Como Resolver Cada Problema](#4-como-resolver-cada-problema)
5. [Patterns de Resiliência](#5-patterns-de-resiliência)
6. [Métricas e Observabilidade](#6-métricas-e-observabilidade)
7. [Roteiro da Demo](#7-roteiro-da-demo)
8. [Nível Avançado](#8-nível-avançado)

---

# 1. FUNDAMENTOS

## O que é Chaos Engineering?

Chaos Engineering é a prática de **injetar falhas intencionalmente** em sistemas para:
- Descobrir fraquezas ANTES que causem incidentes reais
- Validar que os mecanismos de recuperação funcionam
- Construir confiança na resiliência do sistema

## Os 5 Princípios

```
┌─────────────────────────────────────────────────────────────┐
│  1. DEFINA O "STEADY STATE"                                 │
│     → Qual o comportamento normal do sistema?               │
│     → Métricas: latência, error rate, throughput            │
├─────────────────────────────────────────────────────────────┤
│  2. FORMULE UMA HIPÓTESE                                    │
│     → "Se X acontecer, o sistema deve Y"                    │
│     → Exemplo: "Se o banco cair, o cache deve servir"       │
├─────────────────────────────────────────────────────────────┤
│  3. INTRODUZA VARIÁVEIS DO MUNDO REAL                       │
│     → Servidores morrem, redes falham, discos lotam         │
│     → Simule o que realmente acontece em produção           │
├─────────────────────────────────────────────────────────────┤
│  4. TENTE REFUTAR A HIPÓTESE                                │
│     → O sistema se comportou como esperado?                 │
│     → Se não, você descobriu uma fraqueza!                  │
├─────────────────────────────────────────────────────────────┤
│  5. MINIMIZE O BLAST RADIUS                                 │
│     → Comece pequeno, aumente gradualmente                  │
│     → Tenha sempre um "kill switch"                         │
└─────────────────────────────────────────────────────────────┘
```

## Por que fazer Chaos Engineering?

| Sem Chaos | Com Chaos |
|-----------|-----------|
| "Acho que vai funcionar" | "Eu SEI que funciona" |
| Descobre falhas em produção | Descobre falhas em teste |
| Incidentes às 3h da manhã | Experimentos controlados |
| Clientes afetados | Zero impacto |
| Post-mortem reativo | Prevenção proativa |

---

# 2. TIPOS DE FALHAS

## Taxonomia de Falhas em Sistemas Distribuídos

### 🕐 Latência (Lentidão)

**O que é:** Sistema responde, mas demora muito.

**Causas reais:**
- Network congestion
- Database locks
- Garbage collection
- Cold starts
- Dependency lenta

**Sintomas:**
- Timeouts
- Requests acumulando
- Memory crescendo (requests em espera)
- Usuários abandonando

---

### 💥 Erros (Failures)

**O que é:** Sistema retorna erros em vez de sucesso.

**Causas reais:**
- Bug no código
- Database connection pool esgotado
- Serviço externo indisponível
- Certificado expirado
- Quota excedida

**Sintomas:**
- Error rate subindo
- Logs com exceções
- Alertas disparando
- Rollback automático

---

### 📡 Network Partition (Desconexão)

**O que é:** Parte do sistema não consegue falar com outra.

**Causas reais:**
- Cabo de rede cortado
- Firewall mal configurado
- DNS failure
- Cloud region fora
- ISP com problemas

**Sintomas:**
- Timeouts específicos
- Dados desatualizados
- Split brain em clusters
- Inconsistência de dados

---

### 🧠 Resource Exhaustion (Esgotamento)

**O que é:** Sistema fica sem recursos (CPU, memória, disco).

**Causas reais:**
- Memory leak
- Infinite loop
- Log files sem rotação
- Connection leaks
- Tráfego inesperado

**Sintomas:**
- OOM kills
- 100% CPU
- Disco cheio
- Swap thrashing
- Sistema não responsivo

---

# 3. EXPERIMENTOS DE CHAOS

## Experimento 1: Latency Injection

### Configuração
```javascript
// No chaos.js
enableChaos('latency', { ms: 3000 }); // 3 segundos de delay
```

### O que observar
- [ ] Latência P99 subiu de ~50ms para ~3050ms
- [ ] Requests estão acumulando?
- [ ] Timeouts começaram a aparecer?
- [ ] UI mostra loading spinner?

### Hipótese
> "Se adicionarmos 3s de latência, o frontend deve mostrar loading state e não travar"

### Dashboard
Olhe no Grafana: latência subindo, throughput caindo

---

## Experimento 2: Error Injection

### Configuração
```javascript
enableChaos('error', { rate: 30 }); // 30% de falhas
```

### O que observar
- [ ] Error rate subiu para ~30%
- [ ] Retry automático funcionando?
- [ ] Circuit breaker ativou?
- [ ] Mensagem de erro amigável aparece?

### Hipótese
> "Com 30% de erros, o sistema deve fazer retry e mostrar mensagem amigável"

### Dashboard
Error rate em vermelho, availability caindo

---

## Experimento 3: Offline Mode

### Configuração
```javascript
enableChaos('offline'); // 100% de falhas
```

### O que observar
- [ ] Tudo está falhando (como esperado)
- [ ] Cache local está sendo usado?
- [ ] Fallback graceful?
- [ ] Reconexão automática quando voltar?

### Hipótese
> "Se o backend ficar offline, o app deve usar dados em cache e tentar reconectar"

---

# 4. COMO RESOLVER CADA PROBLEMA

## 🕐 Soluções para Latência

### 1. Timeouts

```javascript
// PROBLEMA: Request espera infinitamente
const data = await fetch('/api/data');

// SOLUÇÃO: Timeout de 5 segundos
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 5000);

try {
  const data = await fetch('/api/data', { signal: controller.signal });
  clearTimeout(timeoutId);
} catch (error) {
  if (error.name === 'AbortError') {
    // Timeout! Mostrar mensagem ou usar cache
  }
}
```

### 2. Loading States

```jsx
// PROBLEMA: UI trava enquanto carrega
function Component() {
  const data = useFetch('/api'); // UI congela
  return <div>{data}</div>;
}

// SOLUÇÃO: Estado de loading
function Component() {
  const { data, loading, error } = useFetch('/api');
  
  if (loading) return <Skeleton />; // UI responsiva!
  if (error) return <ErrorMessage />;
  return <div>{data}</div>;
}
```

### 3. Debouncing

```javascript
// PROBLEMA: Muitas requisições simultâneas
input.onChange = () => fetchSearch(input.value);

// SOLUÇÃO: Debounce de 300ms
input.onChange = debounce(() => fetchSearch(input.value), 300);
```

---

## 💥 Soluções para Erros

### 1. Retry com Backoff Exponencial

```javascript
// PROBLEMA: Falha uma vez e desiste
const data = await fetch('/api');

// SOLUÇÃO: Retry com backoff
async function fetchWithRetry(url, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      // Backoff: 1s, 2s, 4s
      await sleep(Math.pow(2, i) * 1000);
    }
  }
}
```

### 2. Circuit Breaker

```javascript
// PROBLEMA: Sistema continua batendo em serviço falho
for (const item of items) {
  await callBrokenService(item); // Todas falham, lento!
}

// SOLUÇÃO: Circuit Breaker
const circuitBreaker = {
  state: 'CLOSED',
  failures: 0,
  threshold: 5,
  timeout: 30000,
  
  async call(fn) {
    if (this.state === 'OPEN') {
      throw new Error('Circuit is OPEN');
    }
    
    try {
      const result = await fn();
      this.failures = 0;
      return result;
    } catch (error) {
      this.failures++;
      if (this.failures >= this.threshold) {
        this.state = 'OPEN';
        setTimeout(() => this.state = 'HALF-OPEN', this.timeout);
      }
      throw error;
    }
  }
};
```

### 3. Fallback Graceful

```javascript
// PROBLEMA: Erro = tela em branco
async function loadData() {
  const data = await fetch('/api'); // Se falhar = crash
  return data;
}

// SOLUÇÃO: Fallback com defaults
async function loadData() {
  try {
    return await fetch('/api');
  } catch (error) {
    console.warn('API falhou, usando cache');
    return getCachedData() || getDefaultData();
  }
}
```

---

## 📡 Soluções para Network Issues

### 1. Cache Local

```javascript
// SOLUÇÃO: IndexedDB ou localStorage como fallback
async function getData(key) {
  try {
    const fresh = await fetch(`/api/${key}`);
    localStorage.setItem(key, JSON.stringify(fresh));
    return fresh;
  } catch (error) {
    // Offline? Usa cache!
    const cached = localStorage.getItem(key);
    if (cached) return JSON.parse(cached);
    throw error;
  }
}
```

### 2. Optimistic Updates

```javascript
// PROBLEMA: UI espera o servidor confirmar
async function likePost(postId) {
  await api.like(postId); // Demora!
  updateUI(); // Só depois
}

// SOLUÇÃO: Atualiza UI imediatamente
async function likePost(postId) {
  updateUI(); // Mostra like instantâneo
  try {
    await api.like(postId);
  } catch (error) {
    rollbackUI(); // Ops, desfaz
    showError('Não foi possível curtir');
  }
}
```

### 3. Reconnection Logic

```javascript
// SOLUÇÃO: Detectar reconexão
window.addEventListener('online', () => {
  console.log('Conexão restaurada!');
  syncPendingChanges();
});

window.addEventListener('offline', () => {
  console.log('Sem conexão');
  showOfflineBanner();
});
```

---

## 🧠 Soluções para Resource Exhaustion

### 1. Pagination

```javascript
// PROBLEMA: Carrega TUDO de uma vez
const allItems = await db.query('SELECT * FROM items'); // 1 milhão de rows!

// SOLUÇÃO: Paginação
const page = await db.query('SELECT * FROM items LIMIT 20 OFFSET ?', [offset]);
```

### 2. Memory Management

```javascript
// PROBLEMA: Arrays crescem infinitamente
const logs = [];
function addLog(msg) {
  logs.push(msg); // Memory leak!
}

// SOLUÇÃO: Ring buffer
const MAX_LOGS = 1000;
function addLog(msg) {
  logs.push(msg);
  if (logs.length > MAX_LOGS) logs.shift();
}
```

### 3. Connection Pooling

```javascript
// PROBLEMA: Nova conexão para cada request
async function query(sql) {
  const conn = await createConnection(); // Caro!
  const result = await conn.query(sql);
  conn.close();
  return result;
}

// SOLUÇÃO: Pool de conexões
const pool = createPool({ max: 10 });
async function query(sql) {
  const conn = await pool.acquire(); // Reutiliza!
  const result = await conn.query(sql);
  pool.release(conn);
  return result;
}
```

---

# 5. PATTERNS DE RESILIÊNCIA

## Pattern 1: Bulkhead (Anteparas)

Isola partes do sistema para que uma falha não derrube tudo.

```
┌─────────────────────────────────────────────────┐
│                    SISTEMA                       │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────┐ │
│  │  Pagamentos │  │   Busca     │  │  Auth    │ │
│  │  (pool: 10) │  │  (pool: 20) │  │ (pool: 5)│ │
│  └─────────────┘  └─────────────┘  └──────────┘ │
│                                                  │
│  Se Pagamentos travar, Busca e Auth continuam!  │
└─────────────────────────────────────────────────┘
```

---

## Pattern 2: Timeout + Retry + Circuit Breaker

A combinação mais poderosa:

```
                    ┌──────────────┐
     Request ──────▶│   TIMEOUT    │
                    │   (5s max)   │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │    RETRY     │
                    │ (3x backoff) │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │   CIRCUIT    │
                    │   BREAKER    │
                    │ (5 fails=open)│
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │   SERVICE    │
                    └──────────────┘
```

---

## Pattern 3: Graceful Degradation

Quando algo falha, oferece funcionalidade reduzida em vez de falha total.

| Componente | Normal | Degradado |
|------------|--------|-----------|
| Recomendações | Personalizadas por ML | Top 10 genérico |
| Busca | Full-text search | Filtro simples |
| Analytics | Real-time | Dados de ontem |
| Chat | Tempo real | Email fallback |

---

# 6. MÉTRICAS E OBSERVABILIDADE

## Os 4 Golden Signals (Google SRE)

```
┌──────────────────────────────────────────────────┐
│  🔢 LATENCY                                       │
│     Quanto tempo para responder?                  │
│     Métrica: P50, P90, P99                        │
│     Alerta: P99 > 500ms                           │
├──────────────────────────────────────────────────┤
│  📊 TRAFFIC                                       │
│     Quantas requisições por segundo?              │
│     Métrica: requests/second                      │
│     Alerta: +50% do baseline                      │
├──────────────────────────────────────────────────┤
│  💥 ERRORS                                        │
│     Qual a taxa de falhas?                        │
│     Métrica: error_rate (%)                       │
│     Alerta: > 1%                                  │
├──────────────────────────────────────────────────┤
│  🔥 SATURATION                                    │
│     Quão "cheio" está o sistema?                  │
│     Métrica: CPU%, Memory%, Queue size            │
│     Alerta: > 80%                                 │
└──────────────────────────────────────────────────┘
```

## SLO / SLI / SLA

```
SLI (Service Level Indicator)
└── O QUE você mede
    Exemplo: "% de requests com latência < 200ms"

SLO (Service Level Objective)
└── QUANTO você quer atingir
    Exemplo: "99.9% das requests em < 200ms"

SLA (Service Level Agreement)
└── O QUE ACONTECE se não atingir
    Exemplo: "Se < 99.5%, cliente recebe crédito"

       ┌────────────────────────────────────┐
       │        SLA: 99.5% (contratual)     │
       │  ┌──────────────────────────────┐  │
       │  │    SLO: 99.9% (objetivo)     │  │
       │  │  ┌────────────────────────┐  │  │
       │  │  │   SLI: medição real    │  │  │
       │  │  │   (ex: 99.95%)         │  │  │
       │  │  └────────────────────────┘  │  │
       │  └──────────────────────────────┘  │
       └────────────────────────────────────┘
```

---

# 7. ROTEIRO DA DEMO (40 min)

## Abertura (5 min)

> "Vocês já acordaram às 3h da manhã com alerta de produção? 
> Chaos Engineering é como fazer simulado de incêndio - 
> descobrir problemas ANTES que eles nos achem."

## Parte 1: O Sistema Saudável (5 min)

1. Mostrar NossoFlix funcionando
2. Abrir Grafana - tudo verde
3. "Este é o steady state"

## Parte 2: Injeção de Latência (10 min)

1. "Hipótese: Se o banco ficar lento, o frontend deve mostrar loading"
2. Ativar latência de 3s
3. Mostrar:
   - Grafana: latência subindo
   - Frontend: loading spinner
   - "Funcionou! O sistema é resiliente"
4. ABORT - voltar ao normal

## Parte 3: Injeção de Erros (10 min)

1. "Hipótese: Com 30% de erros, o sistema deve fazer retry"
2. Ativar error rate 30%
3. Mostrar:
   - Grafana: error rate vermelho
   - Alertas disparando
   - Frontend: mensagens de erro amigáveis
4. Explicar Circuit Breaker
5. ABORT - recuperação

## Parte 4: Blackout Total (5 min)

1. "E se TUDO der errado?"
2. Ativar OFFLINE
3. Mostrar:
   - Grafana: tudo vermelho
   - Frontend: modo offline
   - Cache local funcionando
4. Restaurar - reconexão automática

## Fechamento (5 min)

> "Chaos Engineering não é sobre quebrar coisas.
> É sobre construir confiança.
> É sobre dormir tranquilo sabendo que seu sistema aguenta."

---

# 8. NÍVEL AVANÇADO

## GameDay

Um **GameDay** é um evento planejado onde toda a equipe pratica resposta a incidentes:

1. Defina um cenário realista
2. Não avise a equipe do que vai acontecer
3. Injete o chaos
4. Observe como respondem
5. Documente aprendizados

## Chaos em Produção

Requisitos para chaos em produção:
- [ ] Observabilidade completa
- [ ] Blast radius controlado
- [ ] Kill switch instantâneo
- [ ] Equipe treinada
- [ ] Rollback automático

## Ferramentas Enterprise

| Ferramenta | Uso |
|------------|-----|
| Chaos Monkey | Mata instâncias aleatórias |
| Litmus | Chaos para Kubernetes |
| Gremlin | Plataforma SaaS completa |
| AWS FIS | Chaos nativo na AWS |
| Chaos Blade | Open source da Alibaba |

## Próximos Passos

1. **Semana 1**: Implemente timeout em todas as chamadas
2. **Semana 2**: Adicione retry com backoff
3. **Semana 3**: Implemente circuit breaker
4. **Semana 4**: Primeiro GameDay interno
5. **Mês 2**: Chaos em staging regular
6. **Mês 3**: Chaos em produção (controlado)

---

## 🏆 Checklist de Maturidade

### Nível 1: Iniciante
- [ ] Tenho observabilidade básica
- [ ] Sei o que é steady state
- [ ] Fiz primeiro experimento local

### Nível 2: Intermediário
- [ ] Tenho timeouts em todas as chamadas
- [ ] Implementei retry com backoff
- [ ] Faço chaos regularmente em staging

### Nível 3: Avançado
- [ ] Tenho circuit breakers
- [ ] Faço GameDays trimestrais
- [ ] Time todo sabe responder a incidentes

### Nível 4: Expert
- [ ] Chaos em produção automatizado
- [ ] SLOs definidos e monitorados
- [ ] Cultura de resiliência

---

> **"Não é SE vai falhar, é QUANDO vai falhar. 
> A diferença entre um incidente e uma catástrofe 
> é o quão preparado você está."**

---

*Guia criado para a demo de Chaos Engineering - NossoFlix*
