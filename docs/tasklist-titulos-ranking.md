# Tasklist: títulos nos rankings

## Decisões do produto

- [ ] Confirmar o modelo de disputa: um ranking único por torneio, sem separar participantes em grupos.
- [ ] Aplicar faixas específicas por categoria, conforme a proposta recebida:
  - Grand Slam (chave de 128): 20–39 inscritos = 1 selo; 40–59 = 2; 60–79 = 3; acrescentar 1 selo a cada 20 inscritos.
  - Masters 1000 (chave de 96): 18–36 = 1 selo; 37–55 = 2; 56–74 = 3; acrescentar 1 selo a cada 18 inscritos.
  - Masters 1000 (chave de 56, Monte Carlo e Paris): 16–32 = 1 selo; 33–49 = 2; 50–64 = 3; acrescentar 1 selo a cada 16 inscritos.
  - ATP 500 (chave de 32): 15–30 = 1 selo; 31–46 = 2; 47–62 = 3; acrescentar 1 selo a cada 15 inscritos.
- [ ] Conferir os limites das faixas: os intervalos informados não correspondem exatamente ao incremento indicado (20, 18, 16 ou 15), e alguns limites excedem o tamanho da chave; fechar uma fórmula sem lacunas nem sobreposições antes de implementar.
- [ ] Definir qual total de inscritos determina a faixa e quando ele fica congelado. Sugestão: inscrições válidas no início do torneio, para a premiação não mudar no meio da disputa.
- [ ] Definir os empates na última colocação premiada. Sugestão: todos os empatados recebem o título, mesmo se o total concedido superar a quantidade da faixa.
- [ ] Definir as categorias elegíveis e o tratamento de torneios especiais, cancelados ou sem resultado final: Grand Slam, Masters 1000 e ATP 500.
- [ ] Usar um selo próprio para cada Grand Slam; bolinha de tênis amarela para Masters 1000; bolinha de tênis laranja para ATP 500.

## Dados e regras

- [ ] Revisar o modelo atual de torneios, inscrições e ranking em `lib/data.ts` e no schema do banco.
- [ ] Criar uma forma persistente de registrar títulos concedidos por participante e torneio, incluindo categoria, colocação e nome exibido do torneio.
- [ ] Implementar a concessão idempotente dos títulos após o encerramento e fechamento do resultado do torneio.
- [ ] Usar o ranking final já calculado pelo app e aplicar de forma consistente a regra de corte e empate.
- [ ] Definir como corrigir/recalcular títulos caso o administrador altere um resultado ou reabra um torneio.
- [ ] Excluir participantes sem inscrição válida e torneios que não atinjam os critérios definidos.

## Interface

- [ ] Exibir os títulos junto ao nome do participante no ranking geral e nas outras listas de ranking escolhidas para a primeira entrega.
- [ ] Mostrar os selos sem deslocar pontos, posição, acertos ou precisão; em listas longas, limitar a prévia e indicar quantos títulos adicionais existem.
- [ ] Exibir o nome do torneio ao passar o mouse ou tocar nos selos de Masters 1000 e ATP 500; garantir também acesso por teclado e rótulo para leitores de tela.
- [ ] Permitir consultar a coleção completa de títulos no perfil do participante.
- [ ] Criar estados vazios e adaptar o layout para nomes longos, muitos títulos e telas pequenas.
- [ ] Adicionar textos traduzidos em português e inglês para categorias, nomes acessíveis e informações dos títulos.

## Validação e lançamento

- [ ] Conferir os limites de cada faixa por categoria, incluindo um inscrito abaixo, no início e no fim de cada intervalo e um acima do limite.
- [ ] Conferir empate antes, na e depois da última colocação premiada.
- [ ] Conferir que reprocessar o fechamento não duplica títulos e que uma correção de resultado atualiza a premiação corretamente.
- [ ] Validar navegação por teclado, leitura acessível dos selos e comportamento em celular.
- [ ] Preparar a migração de banco e aplicar em ambiente de homologação.
- [ ] Fazer uma simulação com um torneio já encerrado antes de ativar a concessão para o Australian Open.
- [ ] Publicar a regra de premiação na página de regras e comunicar a mudança aos participantes.
