# 🎬 ROTEIRO DA DEMO - CHAOS ENGINEERING
## Duração: 40 minutos

---

## ⏱️ TIMELINE

| Minuto | Seção | Fala Chave |
|--------|-------|-----------|
| 0-5 | Abertura | "Chaos é sobre confiança, não destruição" |
| 5-10 | Sistema Saudável | "Este é o nosso steady state" |
| 10-20 | Latência | "O que acontece quando fica lento?" |
| 20-30 | Erros | "E se 30% das requests falharem?" |
| 30-35 | Blackout | "E se TUDO der errado de uma vez?" |
| 35-40 | Fechamento | "Agora SABEMOS que o sistema aguenta" |

---

## 📍 ABERTURA (5 min)

### Slide 1: Título
> "Chaos Engineering: Quebrando Coisas para Torná-las Mais Fortes"

### Fala:
> "Quantos aqui já acordaram às 3h da manhã com alerta de produção?"
> 
> [pausa para levantar mãos]
> 
> "Chaos Engineering é como simulado de incêndio. 
> Você não espera o prédio pegar fogo para descobrir 
> que a saída de emergência está trancada."

### Slide 2: O que é
> "Não é vandalismo. É ciência."
> 
> - Hipótese → Experimento → Observação → Aprendizado
> - Netflix inventou em 2011
> - Todas as big techs usam: Amazon, Google, Microsoft

---

## 📍 PARTE 1: SISTEMA SAUDÁVEL (5 min)

### Ação:
1. Abrir http://localhost:5173 (NossoFlix)
2. Navegar pelo site normalmente
3. Abrir http://localhost:3003 (Grafana)

### Fala:
> "Este é o NossoFlix - uma plataforma que permite casais 
> criarem seu próprio 'Netflix' de memórias."
>
> [mostrar site funcionando]
>
> "Olhem o Grafana: tudo verde. 
> Availability: 100%. Error rate: 0%.
> Este é o nosso STEADY STATE."
>
> [apontar métricas]
>
> "Mas... e se algo der errado?"

---

## 📍 PARTE 2: LATÊNCIA (10 min)

### Slide 3: Hipótese
> "Se o banco de dados ficar lento, 
> o frontend deve mostrar loading 
> sem travar ou crashar."

### Ação:
1. Clicar no botão 🔥 (Chaos Panel)
2. Ajustar slider para 3000ms
3. Clicar "INJECT"

### Fala:
> "Vou simular uma situação comum: 
> o banco de dados ficou lento.
> 
> Na vida real isso acontece por:
> - Network congestion
> - Query pesada  
> - Lock de tabela"
>
> [mostrar contador subindo]
>
> "3 segundos de delay em cada request."

### Observar juntos:
1. **Grafana**: latência subindo para 3000ms
2. **Frontend**: loading spinner aparecendo
3. **Experiência**: site ainda funciona, só lento

### Fala:
> "Olhem! O sistema está RESILIENTE.
> - Loading spinner apareceu
> - Não travou
> - Não deu erro
>
> Se não tivéssemos testado isso,
> só descobriríamos em produção às 3h da manhã."

### Ação: ABORT
1. Clicar "STOP" no experimento
2. Mostrar recuperação

### Fala:
> "E quando paramos... voltou ao normal instantaneamente.
> Isso é resiliência."

---

## 📍 PARTE 3: ERROS (10 min)

### Slide 4: Hipótese
> "Com 30% de erros, o sistema deve:
> 1. Fazer retry automático
> 2. Mostrar mensagem amigável
> 3. Circuit breaker deve ativar"

### Ação:
1. Ajustar slider de Error Rate para 30%
2. Clicar "INJECT"

### Fala:
> "Agora vou simular erros aleatórios.
> 30% das requests vão falhar.
> 
> Na vida real:
> - Certificado expirado
> - Quota de API excedida
> - Serviço de terceiro caiu"

### Observar juntos:
1. **Grafana**: 
   - Error rate subindo para ~30%
   - Availability caindo
   - Alertas disparando (vermelho)

2. **Frontend**:
   - Algumas ações falham
   - Mensagens de erro amigáveis
   - Retry funcionando

### Fala:
> "Vejam o que está acontecendo:
>
> - 30% das requests estão falhando [apontar Grafana]
> - O sistema está fazendo RETRY automático [mostrar logs]
> - Mensagens de erro são AMIGÁVEIS, não stack traces
>
> Importante: se eu desativar agora, 
> o que vai acontecer com a taxa de erro?"

### Ação: ABORT
> "Voltou a zero. Sistema se recuperou."

---

## 📍 PARTE 4: BLACKOUT (5 min)

### Slide 5: E se tudo falhar?

### Fala:
> "Último cenário: e se TUDO der errado de uma vez?
> A AWS inteira cair. O Supabase sumir.
> O que acontece?"

### Ação:
1. Clicar "DISCONNECT" (Offline Mode)

### Observar:
1. **Grafana**: Tudo vermelho
2. **Frontend**: Modo offline ativado

### Fala:
> "Olhem: TUDO está falhando.
> Mas o frontend não quebrou.
> 
> - Mostra mensagem 'Sem conexão'
> - Alguns dados ainda aparecem (cache)
> - Quando reconectar, volta a funcionar"

### Ação: RESTORE
> "E pronto. Sistema voltou."

---

## 📍 FECHAMENTO (5 min)

### Slide 6: O que aprendemos

> "O que vocês acabaram de ver:
>
> 1. Sistema aguenta latência de 3 segundos ✅
> 2. Sistema faz retry quando 30% falha ✅
> 3. Sistema tem fallback para blackout ✅
>
> ANTES de fazer Chaos Engineering, eu ACHAVA que funcionava.
> AGORA eu SEI que funciona."

### Slide 7: Como começar

> "Como vocês podem fazer isso:
>
> 1. **Semana 1**: Adicione observabilidade (métricas, logs)
> 2. **Semana 2**: Defina seu steady state
> 3. **Semana 3**: Primeiro experimento em DEV
> 4. **Mês 1**: Experimentos regulares em staging
> 5. **Mês 2**: GameDay com a equipe"

### Slide 8: Cultura

> "Chaos Engineering não é uma ferramenta.
> É uma CULTURA.
>
> É aceitar que falhas VÃO acontecer.
> E estar preparado quando acontecerem.
>
> A diferença entre um incidente de 5 minutos
> e um incidente de 5 horas
> é o quão preparado você está."

### Slide Final: Call to Action

> "O código que mostrei está open source.
> Vocês podem testar no projeto de vocês.
>
> Não esperem a próxima sexta-feira à noite
> para descobrir que o sistema não aguenta.
>
> Testem AGORA. Em ambiente controlado.
> Seus usuários agradecem."

---

## 🔧 CHECKLIST PRÉ-DEMO

### Na véspera:
- [ ] Docker Desktop rodando
- [ ] Containers iniciados: `docker-compose up -d`
- [ ] NossoFlix funcionando: http://localhost:5173
- [ ] Grafana acessível: http://localhost:3003
- [ ] Login no Grafana: admin/nossoflix123
- [ ] Dashboard carregado

### No dia:
- [ ] Fechar notificações
- [ ] Modo "Não Perturbe"
- [ ] Zoom/Teams em tela cheia
- [ ] Navegador limpo (sem abas extras)

### Emergência (se algo quebrar):
> "Isso é exatamente o que Chaos Engineering descobre!
> Acabamos de encontrar um bug em tempo real.
> Vou anotar para corrigir depois da apresentação."

---

## 💬 PERGUNTAS FREQUENTES

### "Isso não vai quebrar produção?"
> "Chaos Engineering PODE rodar em produção,
> mas começamos em ambientes controlados.
> O importante é ter observabilidade e kill switch."

### "Como convencer meu gerente?"
> "Mostre o custo de um incidente não planejado.
> 1 hora de API fora = R$ X em receita perdida.
> Chaos planejado = R$ 0 de impacto."

### "Vocês usam isso de verdade?"
> "Netflix roda Chaos Monkey em produção 24/7.
> Mata servidores aleatórios o tempo todo.
> Por isso ficam no ar mesmo quando AWS cai."

### "Como começar pequeno?"
> "Primeiro experimento: adicione timeout de 5s em uma API.
> Veja o que acontece quando o timeout estoura.
> Se não tiver tratamento, você tem trabalho a fazer."

---

## 🎯 MÉTRICAS DE SUCESSO DA DEMO

- [ ] Audiência entendeu o conceito
- [ ] Grafana mostrou as métricas mudando
- [ ] Pelo menos um "uau" na hora do blackout
- [ ] Perguntas demonstram interesse
- [ ] Alguém pediu acesso ao código
