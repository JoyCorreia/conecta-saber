# Tarefas 001: Plataforma Conecta Saber

**Spec:** [spec.md](spec.md) | **Plano:** [plan.md](plan.md) | **Prazo:** 30/11/2026

Marque `[x]` ao concluir. Uma tarefa só termina quando a verificação indicada passa. Cada `RF-xx` conta como pronto apenas com seus critérios de aceite cobertos por teste.

Tarefas marcadas com **(Joyce)** são feitas por quem entrega o projeto.

## Sprint 1: base e campanha (02 a 04/11)

- [x] **T01** Inicializar `package.json` (Node 22), scripts `dev`, `start`, `migrate`, `seed` e `test`, e `.env.example`.
  Verificação: `npm install` conclui sem erros.
- [x] **T02** Criar `docker-compose.yml` com bancos de desenvolvimento e de teste.
  Verificação: os dois bancos aceitam conexão.
- [x] **T03** Configurar Sequelize e criar `src/app.js`, `src/server.js`, EJS, Bootstrap, `helmet` e páginas de erro 404 e 500.
  Verificação: a aplicação abre localmente e uma rota inexistente mostra a página 404.
- [x] **T04** Criar as migrations de todas as tabelas, com o índice único parcial de `sessoes` e a restrição `EXCLUDE` de `horarios`.
  Verificação: `migrate` e o desfazer das migrations rodam em banco vazio.
- [x] **T05** Criar os models e associações.
  Verificação: teste carrega cada model e uma associação de cada tipo.
- [x] **T06** Criar seeders: disciplinas, linha da `campanha` com as metas iniciais e administrador lido do ambiente.
  Verificação: rodar `seed` duas vezes não duplica registros.
- [x] **T07** Configurar `node:test`, `supertest` e a limpeza do banco de teste entre testes.
  Verificação: `npm test` executa um teste de fumaça em `GET /`.
- [x] **T08** Criar o layout base responsivo, com menu por perfil e mensagens de sucesso e erro.
  Verificação: layout conferido em largura de celular e de computador.
- [x] **T09** Implementar a página da campanha, com chamadas para os cadastros e indicadores vindos de um service. **RF-01**
  Verificação: teste abre `/` sem login e encontra as chamadas e os indicadores.

## Sprint 2: cadastros e acesso (05 a 08/11)

- [x] **T10** (Joyce) Revisar o protótipo das 9 telas no Figma até 08/11.
- [x] **T11** Implementar sessão no PostgreSQL e os middlewares de autenticação e perfil. **RF-04**
  Verificação: teste recebe redirecionamento sem login e 403 com perfil errado.
- [x] **T12** Implementar o cadastro de aluno, com a regra de menor de 18 anos e o registro do consentimento. **RF-02**
  Verificação: testes de e-mail repetido, menor sem responsável, menor com responsável e adulto.
- [x] **T13** Implementar o cadastro de voluntário, com status `pendente`. **RF-03**
  Verificação: teste confirma o status inicial e a senha guardada como hash.
- [x] **T14** Implementar login e logout, com limite de tentativas. **RF-04**
  Verificação: testes de sucesso, mensagem genérica em falha, logout e limite de tentativas.
- [x] **T15** Implementar a lista de pendentes e a aprovação ou recusa de voluntários. **RF-05**
  Verificação: teste confirma a mudança de status e que outros perfis recebem 403.

## Sprint 3: sessões de reforço (09 a 12/11)

- [x] **T16** Implementar a conversão de horários para o fuso de Brasília. **RNF-03**
  Verificação: teste de ida e volta entre o formulário, o banco e a exibição.
- [x] **T17** Implementar a publicação, listagem e remoção de horários. **RF-06**
  Verificação: testes de voluntário não aprovado, data passada, sobreposição, link sem `https://`, remoção de horário reservado e horário de outro voluntário.
- [x] **T18** Implementar a busca de horários livres por disciplina e a reserva. **RF-07**
  Verificação: teste com duas reservas simultâneas confirma só uma; outro teste confirma que o link da sala aparece apenas para os participantes.
- [x] **T19** Implementar a tela "minhas sessões" para aluno e voluntário. **RF-07, RF-08, RF-09**
  Verificação: teste confirma que cada usuário vê apenas as próprias sessões.
- [x] **T20** Implementar o cancelamento por aluno e por voluntário. **RF-08**
  Verificação: testes confirmam que o horário volta a ficar livre, ou deixa de ser oferecido, conforme quem cancela, e que sessão passada não é cancelada.
- [x] **T21** Implementar o registro de sessão realizada ou falta. **RF-09**
  Verificação: testes recusam registro antes do fim do horário e por outro voluntário.

## Sprint 4: indicadores e publicação (13 a 15/11)

- [x] **T22** Implementar o service e o painel de indicadores comparados às metas. **RF-10**
  Verificação: teste cobre aluno com várias sessões contado uma vez, falta não contada e voluntário pendente não contado.
- [x] **T23** Implementar a administração de alcance e metas. **RF-11**
  Verificação: teste confirma a atualização e a validação de números negativos.
- [x] **T24** Revisar responsividade, acessibilidade e textos em todas as telas. **RNF-01, RNF-02**
  Verificação: todas as telas percorridas em largura de celular e por teclado.
- [x] **T25** (Joyce) Criar o repositório no GitHub e as contas no Render e no Neon.
- [x] **T26** Conectar o repositório remoto e enviar o código.
  Verificação: o código aparece no GitHub sem `.env` nem material da disciplina.
- [x] **T27** Publicar banco e aplicação e confirmar se o Neon aceita `btree_gist`. **RNF-04**
  Verificação: a URL pública abre em HTTPS, e o fluxo completo funciona, do cadastro ao painel.
- [x] **T28** (Joyce) Combinar os 5 colegas testadores até 15/11.

## Sprint 5: documentação (16 a 19/11)

- [x] **T29** Criar os diagramas UML em `docs/modelagem/`: casos de uso, classes, sequência da reserva e atividades.
  Verificação: os diagramas conferem com o código final.
- [x] **T30** Criar em `docs/banco/` os modelos conceitual e lógico, o projeto físico e o dicionário de dados.
  Verificação: todas as tabelas e colunas das migrations estão no dicionário.
- [x] **T31** Registrar as revisões da etapa 1, incluindo a mudança de cronograma e o comparativo entre proposta e sistema.
- [x] **T32** Escrever o manual de uso em `docs/manual/`, por perfil.
  Verificação: alguém consegue seguir o manual na aplicação publicada.
  Verificado pela Joyce na aplicação publicada em 07/12.
- [x] **T33** Criar o template do laudo em `docs/testes/`, com nome, data, o que funcionou, o que não funcionou e o que não foi testado.
- [x] **T34** Atualizar o `README.md` com instalação, execução, testes e links.
- [x] **T35** (Joyce) Gravar o vídeo narrado de pelo menos 5 minutos.
  Um único vídeo (OneDrive) atende T35 e T41; o link está nos dois campos do formulário.

## Sprint 6: testes e correções (20 a 27/11)

- [x] **T36** (Joyce) Enviar a URL, o template e o aviso de usar dados fictícios aos colegas.
  Os relatos chegaram no formato do formulário da etapa 2 e estão em `docs/testes/laudos-recebidos.md`.
- [x] **T37** (Joyce) Reunir os 5 laudos preenchidos e as evidências até 23/11.
- [x] **T38** Classificar as falhas relatadas e decidir o que será corrigido.
- [x] **T39** Corrigir as falhas selecionadas, cada uma com teste e publicação.
  Verificação: `npm test` passa e cada correção é conferida na URL pública.
  - [x] **T39a** L1: página de cadastro recebido, com os próximos passos do voluntário pendente (RF-03).
  - [x] **T39b** L4: busca com as disciplinas de interesse do aluno em primeiro lugar (RF-07).
  - [x] **T39c** L6 e L11: destaque "100% online e gratuito" e lista de disciplinas na página da campanha (RF-01).
  - [x] **T39d** L7, L8 e L12: seção "Segurança e privacidade" na página da campanha, com link no rodapé (RF-01).
- [x] **T40** Consolidar o laudo de qualidade em PDF, com erros, correções e evidências reais.
  Feito em `docs/testes/laudo-qualidade.md` e `.pdf`, com prints em `docs/testes/evidencias/`.
- [x] **T41** (Joyce) Gravar o vídeo das correções, com até 5 minutos.
  Mesmo vídeo da T35.

## Entrega (28 a 30/11)

- [x] **T42** Conferir requisitos, spec, plano e documentação contra o sistema final.
  Feito em 07/12: todos os RF têm teste (115/115), todas as rotas estão no plano, os diagramas e o banco seguem válidos, e README, revisão da etapa 1, spec e manual foram atualizados.
- [x] **T43** Preencher os dados técnicos e links do formulário da etapa 2.
  Repositório, solução, vídeo, testes e laudo preenchidos em 07/12.
- [x] **T44** (Joyce) Preencher nome e RGM, revisar e entregar até 30/11.
  Entregue pela Joyce em 07/12
