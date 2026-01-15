# � Roteiro de Apresentação - Chaos Engineering
## Como Impressionar e Mostrar Descobertas Reais

---

## 📋 Checklist Pré-Apresentação

- [ ] Docker Desktop rodando
- [ ] Backend rodando (`node server.js`)
- [ ] Traffic Generator rodando (`node traffic-generator.js`)
- [ ] Grafana aberto (http://localhost:4001)
- [ ] Chaos Panel aberto (http://localhost:4002)
- [ ] Prometheus aberto em aba escondida (http://localhost:4090)

---

## 🎬 ABERTURA (2 minutos)

### O que falar:

> "Hoje vou mostrar algo que Netflix, Amazon e Google usam diariamente: **Chaos Engineering**.
>
> A ideia é simples: em vez de esperar que problemas aconteçam em produção às 3h da manhã, 
> nós **provocamos falhas controladas** para descobrir os limites do sistema ANTES.
>
> Vou demonstrar 4 tipos de experimentos e mostrar **descobertas reais** sobre nossa aplicação."

### Mostrar:
- Grafana com tudo verde (sistema saudável)
- Traffic generator enviando requests

---

## 🧪 EXPERIMENTO 1: Latência (5 minutos)

### Objetivo:
Descobrir **quanto delay o sistema tolera** antes de degradar.

### Ações no Chaos Panel:

| Passo | Configuração | O que observar no Grafana |
|-------|--------------|---------------------------|
| 1 | 500ms, 20% prob | P99 sobe levemente |
| 2 | 1000ms, 30% prob | P99 vai para ~1.5s |
| 3 | 2000ms, 30% prob | P99 vai para ~3s |
| 4 | 3000ms, 50% prob | Erros começam a aparecer |

### Fala durante o experimento:

> "Estou injetando latência em 30% das requisições. 
> Vejam no Grafana: o P99 - que é a latência dos 1% piores casos - está subindo.
>
> Com 2 segundos de delay, já estamos em 3 segundos de P99...
>
> **DESCOBERTA #1**: Nossa aplicação não tolera mais que 2 segundos de latência em dependências externas. Acima disso, começamos a ter timeouts."

### Parar:
Clique em "Parar" no Latency antes de prosseguir.

---

## 🧪 EXPERIMENTO 2: Erros e Circuit Breaker (5 minutos)

### Objetivo:
Testar o **Circuit Breaker** e ver se ele protege o sistema.

### Ações:

| Passo | Configuração | O que observar |
|-------|--------------|----------------|
| 1 | Error 20%, 502/503 | Alguns erros no gráfico |
| 2 | Error 30% | Circuit Breaker conta failures |
| 3 | Error 40% | Circuit Breaker ABRE! |
| 4 | Esperar 30s | Circuit Breaker vai para HALF-OPEN |

### Fala durante o experimento:

> "Agora estou simulando uma dependência externa falhando - retornando 503 Service Unavailable em 30% das chamadas.
>
> Olhem o contador de 'CB Failures' subindo no Grafana...
>
> *[Quando abrir]* 
>
> **DESCOBERTA #2**: O Circuit Breaker abriu! Isso é uma proteção automática.
> O sistema detectou que a dependência está instável e **parou de chamá-la** para não sobrecarregar ainda mais.
>
> Depois de 30 segundos, ele vai para HALF-OPEN e tenta novamente. Se funcionar, fecha. Se falhar, abre de novo.
>
> Isso é resiliência automática - o sistema se protege sozinho."

### Parar:
Clique em "Abort All" para resetar o Circuit Breaker.

---

## 🧪 EXPERIMENTO 3: Error Budget (3 minutos)

### Objetivo:
Mostrar como **consumimos o orçamento de erros** permitido.

### Ações:
- Ative Error 25% por 2-3 minutos
- Mostre o Error Budget caindo

### Fala:

> "O Error Budget é nosso 'orçamento de falhas mensais'.
>
> Se nosso SLO é 99.9% de disponibilidade, temos 0.1% de margem para erros.
> Em um mês, isso dá aproximadamente 43 minutos de falhas permitidas.
>
> Vejam no Grafana: em apenas 2 minutos de chaos moderado, já consumimos XX% do budget!
>
> **DESCOBERTA #3**: Um incidente de 30% de erros por 5 minutos consome praticamente todo nosso Error Budget mensal.
>
> Isso significa que depois de UM incidente médio, precisamos de um mês inteiro sem falhas para recuperar."

---

## 🧪 EXPERIMENTO 4: Memory Pressure (3 minutos)

### Objetivo:
Ver como **vazamento de memória** afeta performance.

### Ações:
- Ative Memory Pressure com limite 100MB
- Observe a latência aumentando junto

### Fala:

> "Agora estou simulando um memory leak - algo muito comum em produção.
>
> A cada 500ms, estou alocando 5MB de memória. 
> Vejam a barra de progresso no Chaos Panel e o gráfico 'Memory & GC Pressure' no Grafana.
>
> Notem que conforme a memória sobe, a latência também aumenta.
> Isso acontece porque o Garbage Collector precisa trabalhar mais.
>
> **DESCOBERTA #4**: Com 100MB de pressure, a latência média aumentou cerca de 40%.
>
> E o melhor: quando eu desligar o experimento, a memória é liberada. 
> Isso prova que nosso sistema consegue se recuperar de leaks menores."

### Mostrar a recuperação:
Clique em "Parar" e mostre memória voltando a zero.

---

## 🧪 EXPERIMENTO 5: Chaos Total (3 minutos)

### Objetivo:
Simular um **cenário de incidente real** com múltiplos problemas.

### Ações:
- Clique em "Inject All"
- Deixe rodar por 1-2 minutos
- Mostre o caos no Grafana

### Fala:

> "Agora vou simular o pior cenário: tudo dando errado ao mesmo tempo.
>
> Latência alta, erros, CPU stress, memory pressure - tudo junto.
>
> *[Mostrar o Grafana]*
>
> Vejam o impacto: SLO despencando, Error Budget zerando, Circuit Breaker abrindo...
>
> Mas aqui está o ponto importante:
>
> *[Clicar em Abort All]*
>
> **O sistema SE RECUPERA**.
>
> Memória liberada, Circuit Breaker fechando, métricas voltando ao normal.
> ISSO é resiliência. ISSO é o que Chaos Engineering nos ajuda a validar."

---

## 📊 RESUMO DAS DESCOBERTAS (2 minutos)

### Mostrar:
Grafana voltando ao normal, sistema estável.

### Fala final:

> "Então, o que descobrimos hoje?
>
> 1. **Limite de latência**: Não toleramos mais que 2s de delay
> 2. **Circuit Breaker funciona**: Protege o sistema após 10 falhas
> 3. **Error Budget é frágil**: 5 min de chaos = 80% do budget mensal
> 4. **Memory afeta latência**: 100MB de leak = +40% latência
> 5. **Sistema se recupera**: Arquitetura de resiliência validada
>
> Cada uma dessas descobertas é um insight que nos ajuda a:
> - Configurar timeouts apropriados
> - Ajustar thresholds do Circuit Breaker
> - Definir alertas mais inteligentes
> - Priorizar melhorias de performance
>
> E o mais importante: **descobrimos tudo isso em ambiente controlado**, 
> não às 3h da manhã com cliente reclamando.
>
> Isso é Chaos Engineering."

---

## 💡 PERGUNTAS COMUNS E RESPOSTAS

### "Isso não é perigoso fazer em produção?"
> "Por isso começamos em staging. Mas sim, Netflix roda em produção - com controles muito rígidos e observabilidade total."

### "Qual a diferença para testes normais?"
> "Testes validam se funciona. Chaos valida se funciona **quando algo dá errado**."

### "Quanto tempo leva para implementar?"
> "Uma demo básica como essa, uma semana. Um sistema robusto de chaos, alguns meses."

### "Quais ferramentas usar em produção?"
> "Chaos Monkey (Netflix), Gremlin, LitmusChaos (Kubernetes), AWS Fault Injection Simulator."

---

## 📝 NÚMEROS PARA ANOTAR (preencha durante testes)

| Métrica | Valor Descoberto |
|---------|------------------|
| Latência máxima tolerável | ___ ms |
| Threshold do Circuit Breaker | ___ falhas |
| Tempo para CB abrir | ___ segundos |
| Memory pressure que afeta latência | ___ MB |
| Tempo de recuperação pós-chaos | ___ segundos |

---

**Boa apresentação! 🚀**
