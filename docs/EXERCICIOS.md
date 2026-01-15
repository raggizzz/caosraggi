# 🎯 EXERCÍCIOS PRÁTICOS DE CHAOS ENGINEERING

Complete estes exercícios para dominar Chaos Engineering!

---

## 📚 NÍVEL 1: INICIANTE

### Exercício 1.1: Primeiro Experimento
**Objetivo**: Executar seu primeiro experimento de chaos

**Passos**:
1. Inicie a stack de observabilidade
2. Abra o NossoFlix com `?chaos_admin=true`
3. Abra o Grafana em outra aba
4. Injete 1000ms de latência
5. Observe as métricas por 30 segundos
6. Pare o experimento

**Perguntas**:
- [ ] A latência subiu no Grafana?
- [ ] O frontend mostrou loading?
- [ ] Quanto tempo levou para voltar ao normal após ABORT?

---

### Exercício 1.2: Interpretando Métricas
**Objetivo**: Entender o que cada métrica significa

Olhe o Grafana e responda:
1. O que significa "Error Rate 5%"?
2. Por que P99 é mais importante que média?
3. O que é "Availability SLO"?

**Auto-correção**:
- Error Rate 5% = 5 de cada 100 requests falharam
- P99 mostra o pior caso (99% são melhores que isso)
- Availability = % de uptime, SLO é o objetivo

---

## 📚 NÍVEL 2: INTERMEDIÁRIO

### Exercício 2.1: Circuit Breaker
**Objetivo**: Ver o circuit breaker funcionar

**Setup**:
```javascript
// No console do browser:
import { supabaseBreaker } from './lib/resilience';
console.log(supabaseBreaker.getStatus());
```

**Teste**:
1. Ative error rate de 80%
2. Faça várias ações no site
3. Observe o console - o circuit deve abrir
4. Pare o chaos
5. Espere 30 segundos - deve mudar para HALF_OPEN
6. Faça uma ação com sucesso - deve voltar a CLOSED

**Verificação**:
- [ ] Circuit mudou para OPEN após 5 falhas?
- [ ] Mudou para HALF_OPEN após timeout?
- [ ] Voltou a CLOSED após sucesso?

---

### Exercício 2.2: Implementar Retry
**Objetivo**: Adicionar retry a uma função que não tem

**Código atual** (sem retry):
```javascript
async function getSiteStats(siteId) {
    const { data, error } = await supabase
        .from('analytics')
        .select('*')
        .eq('site_id', siteId);
    
    if (error) throw error;
    return data;
}
```

**Sua tarefa**: Modifique para usar `withRetry`:

```javascript
// Sua implementação aqui
import { withRetry } from './resilience';

async function getSiteStats(siteId) {
    return withRetry(async () => {
        // ... seu código
    }, { maxRetries: 3 });
}
```

---

### Exercício 2.3: Fallback com Cache
**Objetivo**: Implementar fallback para quando API falhar

**Cenário**: A função `getMySites()` precisa de fallback

**Template**:
```javascript
import { withFallback } from './resilience';

async function getMySitesSafe() {
    return withFallback(
        // Função principal
        () => getMySites(),
        // Fallback
        () => {
            const cached = localStorage.getItem('my_sites');
            return cached ? JSON.parse(cached) : [];
        },
        { defaultValue: [] }
    );
}
```

**Teste**:
1. Ative modo OFFLINE
2. Chame `getMySitesSafe()`
3. Deve retornar dados do cache (se tiver) ou array vazio

---

## 📚 NÍVEL 3: AVANÇADO

### Exercício 3.1: Criar Nova Métrica
**Objetivo**: Adicionar uma métrica customizada ao Prometheus

1. Abra `src/lib/chaos.js`
2. Adicione ao `chaosMetrics`:
   ```javascript
   recoveryTime: 0  // Tempo para recuperar após chaos
   ```
3. Atualize `getPrometheusMetrics()` para exportar
4. Verifique no Pushgateway se aparece

---

### Exercício 3.2: Criar Novo Experimento
**Objetivo**: Adicionar experimento de "Slow Database"

**Especificação**:
- Novo tipo: `slowdb`
- Multiplica o tempo de cada query
- Factor de 1x a 10x

**Implementação**:
1. Adicione ao `chaosState`:
   ```javascript
   slowdb: { enabled: false, factor: 1 }
   ```
2. Modifique `withChaos` para aplicar o delay multiplicado
3. Adicione UI no ChaosPanel
4. Teste!

---

### Exercício 3.3: GameDay Simulado
**Objetivo**: Conduzir um GameDay completo

**Cronograma (30 min)**:
1. (0-5 min) Documenta steady state
2. (5-10 min) Define hipóteses
3. (10-20 min) Executa experimentos
4. (20-25 min) Documenta descobertas
5. (25-30 min) Cria action items

**Template de Documentação**:
```markdown
# GameDay - [DATA]

## Steady State
- Latência média: ___ms
- Error rate: ___%
- Availability: ___%

## Hipóteses Testadas
1. [ ] ...
2. [ ] ...

## Descobertas
1. ...
2. ...

## Action Items
1. ...
2. ...
```

---

## 📚 NÍVEL 4: EXPERT

### Exercício 4.1: Chaos em CI/CD
**Objetivo**: Automatizar chaos no pipeline

Crie um job no GitHub Actions que:
1. Sobe a aplicação
2. Roda experimento de latência por 30s
3. Verifica que error rate < 5%
4. Falha o build se não passar

---

### Exercício 4.2: Alerta Customizado
**Objetivo**: Criar alerta que dispara antes do SLA

**Spec**:
- SLA: 99.5% disponibilidade
- SLO: 99.9% (margem de segurança)
- Alerta: quando chegar em 99.7%

Adicione em `observability/alerts.yml`

---

### Exercício 4.3: Blast Radius Control
**Objetivo**: Limitar impacto do chaos

Modifique o sistema para:
1. Chaos só afeta 10% dos usuários
2. Baseado no ID do usuário (hash)
3. O resto funciona normal

**Hint**:
```javascript
function shouldApplyChaos(userId) {
    const hash = hashCode(userId);
    return hash % 100 < chaosState.blastRadius;
}
```

---

## ✅ CHECKLIST DE COMPLETUDE

### Básico
- [ ] Executei 3 experimentos diferentes
- [ ] Sei interpretar o Grafana
- [ ] Entendo steady state

### Intermediário  
- [ ] Implementei retry em uma função
- [ ] Circuit breaker funcionando
- [ ] Fallback com cache

### Avançado
- [ ] Criei métrica customizada
- [ ] Fiz um GameDay
- [ ] Documentei descobertas

### Expert
- [ ] Chaos no CI/CD
- [ ] Alertas personalizados
- [ ] Blast radius controlado

---

## 🏆 CERTIFICAÇÃO

Complete todos os exercícios e você será um **Chaos Engineer**!

```
┌────────────────────────────────────────────────────┐
│                                                    │
│         🎓 CERTIFICADO DE CONCLUSÃO 🎓            │
│                                                    │
│         CHAOS ENGINEERING SPECIALIST              │
│                                                    │
│         Conferido a: ________________             │
│                                                    │
│         Por completar todos os exercícios         │
│         e demonstrar proficiência em:              │
│                                                    │
│         ✓ Observabilidade                         │
│         ✓ Experimentos de Chaos                   │
│         ✓ Patterns de Resiliência                 │
│         ✓ Resposta a Incidentes                   │
│                                                    │
│         Data: ___/___/______                      │
│                                                    │
└────────────────────────────────────────────────────┘
```
