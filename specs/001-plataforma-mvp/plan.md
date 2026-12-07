# Plano 001: Plataforma Conecta Saber

**Spec:** [spec.md](spec.md)
**Status:** aprovado em 2026-11-01

## Arquitetura

Aplicação monolítica em MVC, com páginas renderizadas no servidor. Não há API separada nem front-end em framework, o que mantém um único deploy.

```text
Navegador -> Express (rotas -> middlewares -> controllers) -> services -> models Sequelize -> PostgreSQL
                                     |
                                views EJS
```

- **Controllers** tratam a requisição e escolhem a resposta.
- **Services** concentram as regras de negócio (reserva, cancelamento, indicadores), o que permite testá-las sem HTTP.
- **Models** representam as tabelas.

## Dependências

| Pacote | Uso | Requisito |
| --- | --- | --- |
| `express`, `ejs` | Servidor e páginas | Todos |
| `sequelize`, `pg`, `sequelize-cli` | Acesso ao banco e migrations | Todos |
| `express-session`, `connect-pg-simple` | Sessão de login guardada no PostgreSQL | RF-04 |
| `bcryptjs` | Hash de senha, sem compilação nativa | RF-02, RF-03, RF-04 |
| `express-validator` | Validação no servidor | RF-02, RF-03, RF-06 |
| `helmet`, `express-rate-limit` | Cabeçalhos de segurança e limite de tentativas de login | RF-04 |
| `luxon` | Conversão de horários para o fuso de Brasília | RNF-03 |
| `bootstrap` | Layout responsivo, servido pela própria aplicação | RNF-01 |
| `supertest` (dev) | Testes de rotas, com o executor nativo `node:test` | Constituição, item 4 |

## Estrutura de pastas

```text
src/
  server.js          inicialização
  app.js             configuração do Express, sem abrir porta (usado nos testes)
  config/            banco e sessão
  models/
  migrations/
  seeders/
  routes/
  controllers/
  services/
  middlewares/       autenticação, perfil, tratamento de erros
  validators/
  views/
  public/
tests/
docs/
  modelagem/         diagramas UML (Draw.io)
  banco/             modelos conceitual e lógico, dicionário de dados
  prototipo/         telas do Figma
  manual/            manual de uso
  testes/            template e laudo de qualidade
  revisao-etapa1.md  revisão da proposta da etapa 1
docker-compose.yml   PostgreSQL local
.env.example
```

## Modelo de dados

```mermaid
erDiagram
    USUARIOS ||--o| ALUNOS : "é"
    USUARIOS ||--o| VOLUNTARIOS : "é"
    ALUNOS }o--o{ DISCIPLINAS : "tem interesse"
    VOLUNTARIOS }o--o{ DISCIPLINAS : "ensina"
    VOLUNTARIOS ||--o{ HORARIOS : "publica"
    DISCIPLINAS ||--o{ HORARIOS : "classifica"
    HORARIOS ||--o{ SESSOES : "gera"
    ALUNOS ||--o{ SESSOES : "participa"
```

| Tabela | Colunas principais |
| --- | --- |
| `usuarios` | `id`, `nome`, `email` (único), `senha_hash`, `perfil` (aluno, voluntario, admin), `criado_em` |
| `alunos` | `usuario_id` (PK e FK), `data_nascimento`, `serie`, `responsavel_nome`, `responsavel_email`, `consentimento_em` |
| `voluntarios` | `usuario_id` (PK e FK), `apresentacao`, `status` (pendente, aprovado, recusado), `avaliado_em` |
| `disciplinas` | `id`, `nome` (único) |
| `aluno_disciplinas` | `aluno_id`, `disciplina_id` (PK composta) |
| `voluntario_disciplinas` | `voluntario_id`, `disciplina_id` (PK composta) |
| `horarios` | `id`, `voluntario_id`, `disciplina_id`, `inicio`, `duracao_min`, `fim`, `link_sala`, `ativo` |
| `sessoes` | `id`, `horario_id`, `aluno_id`, `status` (agendada, realizada, falta, cancelada), `criado_em` |
| `campanha` | Linha única: `meta_voluntarios`, `meta_alunos`, `meta_sessoes`, `meta_alcance`, `alcance_atual`, `atualizado_em` |

A tabela `session`, de login, é usada pelo `connect-pg-simple` e criada por migration, para ficar versionada com o restante do esquema.

### Regras garantidas pelo banco

- **Uma reserva por horário (RF-07):** índice único parcial em `sessoes(horario_id) WHERE status <> 'cancelada'`. Em reservas simultâneas, o banco aceita uma e a outra recebe a mensagem de horário indisponível.
- **Sem sobreposição (RF-06):** restrição `EXCLUDE` com `btree_gist` em `voluntario_id` e no intervalo `inicio`–`fim`, limitada a horários ativos. O Neon aceitou a extensão na primeira migration publicada (29/11).
- **Dados do responsável:** `CHECK` não cobre a idade de forma confiável, então essa regra fica no service do RF-02.

### Estado do horário

Não existe coluna de situação, para evitar informação duplicada. Um horário está **livre** quando está ativo, ainda não começou e não tem sessão diferente de `cancelada`.

| Ação | Efeito |
| --- | --- |
| Voluntário remove horário sem reserva | `horarios.ativo = false` |
| Aluno cancela | `sessoes.status = 'cancelada'`; o horário volta a estar livre |
| Voluntário cancela | Sessão cancelada e `horarios.ativo = false`, na mesma transação |

### Indicadores (RF-10)

Calculados por consulta a cada acesso, sem tabela de totais:

- **Voluntários:** `voluntarios` com status `aprovado`.
- **Alunos atendidos:** `aluno_id` distintos em sessões `realizada`.
- **Sessões:** sessões `realizada`.
- **Alcance:** `campanha.alcance_atual`, atualizado pelo administrador.

## Rotas

| Método e caminho | Perfil | Requisito |
| --- | --- | --- |
| `GET /` | Público | RF-01, RF-10 |
| `GET, POST /cadastro/aluno` | Público | RF-02 |
| `GET, POST /cadastro/voluntario` | Público | RF-03 |
| `GET /cadastro/voluntario/recebido` | Público | RF-03 |
| `GET, POST /login`; `POST /logout` | Público; autenticado | RF-04 |
| `GET /admin/voluntarios` | Admin | RF-05 |
| `POST /admin/voluntarios/:id/aprovar` e `/recusar` | Admin | RF-05 |
| `GET, POST /voluntario/horarios` | Voluntário aprovado | RF-06 |
| `POST /voluntario/horarios/:id/remover` | Voluntário dono | RF-06 |
| `GET /horarios?disciplina=` | Aluno | RF-07 |
| `POST /horarios/:id/reservar` | Aluno | RF-07 |
| `GET /sessoes` | Aluno ou voluntário | RF-07, RF-08, RF-09 |
| `POST /sessoes/:id/cancelar` | Participante da sessão | RF-08 |
| `POST /sessoes/:id/registrar` | Voluntário da sessão | RF-09 |
| `GET, POST /admin/campanha` | Admin | RF-11 |

Toda rota com `:id` confere se o registro pertence ao usuário logado. Formulários usam `POST` e, depois de sucesso, redirecionam para evitar reenvio.

## Telas

Campanha, cadastro de aluno, cadastro de voluntário, login, busca de horários, minhas sessões, horários do voluntário, voluntários pendentes e administração da campanha. O protótipo do Figma cobre essas nove telas, com as mensagens de erro exigidas pelo material da disciplina.

## Segurança

- Senhas com bcrypt e cookie de sessão `httpOnly`, `secure` em produção e `sameSite=lax`, que bloqueia `POST` vindo de outros sites.
- Consultas pelo Sequelize, sem SQL montado com texto do usuário.
- Saída sempre com `<%= %>` no EJS, que escapa HTML.
- `link_sala` aceita apenas URLs `https://`.
- O administrador é criado pelo seeder com `ADMIN_EMAIL` e `ADMIN_SENHA`; não há cadastro público desse perfil.

## Horários e fuso

O banco guarda `timestamptz`. O formulário é interpretado no fuso `America/Sao_Paulo`, e a exibição usa o mesmo fuso, com `luxon`.

## Testes

| Nível | O que cobre | Ferramenta |
| --- | --- | --- |
| Serviço | Regras de reserva, cancelamento, consentimento e indicadores | `node:test` |
| Rotas | Fluxos, acesso por perfil e propriedade de registros | `supertest` |
| Banco | Reservas simultâneas e sobreposição, em PostgreSQL real | `node:test` |
| Aceitação | Testes dos 5 colegas no ambiente publicado | Laudo em `docs/testes/` |

Os testes automatizados rodam em um banco separado, que sobe com o Docker Compose. Cada `RF-xx` terá ao menos um teste com o código do requisito no nome.

## Implantação

- **Banco:** projeto no Neon, com conexão SSL.
- **Aplicação:** Web Service no Render, com deploy a partir da branch `main`. Comando de início: `npm run migrate && npm run seed && node src/server.js`. O seed roda a cada deploy porque é idempotente (`ON CONFLICT DO NOTHING`) e porque o plano gratuito não oferece terminal para rodá-lo uma única vez.
- **Variáveis:** `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_SENHA`, `NODE_ENV`, `NODE_VERSION` (22).
- **Endereços:** repositório em https://github.com/JoyCorreia/conecta-saber e aplicação em https://conecta-saber.onrender.com.
- **Limitação do plano gratuito:** o serviço hiberna sem uso, e o primeiro acesso pode demorar. Os testadores e o tutor devem ser avisados.

Depende de criar o repositório remoto e as contas no Render e no Neon. O desenvolvimento local não depende disso.

## Sequência de entrega

O prazo de entrega é 30/11/2026. As sprints de duas semanas previstas na proposta da etapa 1 não cabem nesse prazo, então foram encurtadas. Cada sprint termina com a aplicação funcionando localmente.

| Sprint | Período | Entrega | Requisitos |
| --- | --- | --- | --- |
| 1 | 02 a 04/11 | Base do projeto, banco, migrations, layout e página da campanha | RF-01 |
| 2 | 05 a 08/11 | Cadastros, login e aprovação de voluntários | RF-02 a RF-05 |
| 3 | 09 a 12/11 | Horários, agendamento, cancelamento e registro | RF-06 a RF-09 |
| 4 | 13 a 15/11 | Painel, administração da campanha e publicação | RF-10, RF-11, RNF-04 |
| 5 | 16 a 19/11 | UML, dicionário, manual, template do laudo e vídeo narrado | Situações 1 e 2 |
| 6 | 20 a 27/11 | Testes com colegas (até 23/11), correções, laudo e vídeo das correções | Situação 3 |
| Folga | 28 a 30/11 | Revisão do formulário e entrega | Formulário da etapa 2 |

Os vídeos e os testes com colegas são feitos por quem entrega o projeto. Os 5 colegas devem estar combinados até 15/11, quando a aplicação for publicada. O protótipo no Figma deve estar revisado até 08/11.

## Riscos

| Risco | Tratamento |
| --- | --- |
| Atraso nas primeiras sprints reduzir o tempo de testes | A publicação até 15/11 é o marco fixo; se atrasar, cortar primeiro o RF-08 ou o RF-11 |
| `btree_gist` indisponível no Neon | Validar a sobreposição em transação |
| Plano gratuito do Neon ou do Render mudar | Conferir os limites ao criar as contas |
| Dados pessoais reais durante os testes | Orientar os colegas a usar dados fictícios |
