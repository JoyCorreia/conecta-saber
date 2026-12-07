# Conecta Saber

Plataforma web da campanha Conecta Saber (ODS 4 – Educação de Qualidade), que conecta voluntários a alunos que precisam de reforço escolar gratuito.

Projeto Integrador Transdisciplinar de Engenharia de Software II.

## Links

| O quê | Onde |
| --- | --- |
| Aplicação publicada | https://conecta-saber.onrender.com |
| Repositório | https://github.com/JoyCorreia/conecta-saber |
| Manual de uso, por perfil | [docs/manual/](docs/manual/README.md) |
| Requisitos (spec), plano e tarefas | [specs/001-plataforma-mvp/](specs/001-plataforma-mvp/) |
| Diagramas UML | [docs/modelagem/](docs/modelagem/README.md) |
| Banco de dados: modelos e dicionário | [docs/banco/](docs/banco/README.md) |
| Revisão da proposta da etapa 1 | [docs/revisao-etapa1.md](docs/revisao-etapa1.md) |
| Template do laudo de teste | [docs/testes/template-laudo.md](docs/testes/template-laudo.md) |
| Testes com colegas e decisões | [docs/testes/laudos-recebidos.md](docs/testes/laudos-recebidos.md) |
| Laudo de qualidade, com evidências | [docs/testes/laudo-qualidade.pdf](docs/testes/laudo-qualidade.pdf) ([versão em Markdown](docs/testes/laudo-qualidade.md)) |

No plano gratuito do Render, o serviço "dorme" depois de 15 minutos sem uso, e o primeiro acesso pode levar até 1 minuto.

## O que a plataforma faz

- **Visitante:** vê a campanha e os indicadores, e se cadastra como aluno ou voluntário.
- **Aluno:** busca horários livres por disciplina, reserva, entra na sala online e cancela, se precisar. Menores de 18 anos se cadastram com os dados e o consentimento do responsável.
- **Voluntário:** depois de aprovado, publica horários com link da sala e registra se cada sessão foi realizada ou se o aluno faltou.
- **Administrador:** aprova ou recusa voluntários e atualiza o alcance nas redes sociais e as metas da campanha.

## Stack

Node.js 22, Express 5, EJS e Bootstrap nas telas, Sequelize com PostgreSQL 17, no padrão MVC. Em produção, a aplicação roda no Render e o banco no Neon.

## Instalação

Pré-requisitos: [Node.js](https://nodejs.org) 22 ou mais recente e [Docker](https://www.docker.com) com Docker Compose, para o PostgreSQL local.

```bash
git clone https://github.com/JoyCorreia/conecta-saber.git
cd conecta-saber
npm install
cp .env.example .env
```

No `.env`, troque `SESSION_SECRET` por um texto longo e aleatório, e `ADMIN_EMAIL` e `ADMIN_SENHA` pelos dados do administrador.

| Variável | Para que serve |
| --- | --- |
| `NODE_ENV` | `development`, `test` ou `production`. Em produção, ativa SSL no banco e cookies seguros. |
| `PORT` | Porta do servidor. O padrão é 3000. |
| `DATABASE_URL` | Conexão com o PostgreSQL |
| `SESSION_SECRET` | Chave que assina o cookie de login. Sem ela, a aplicação não inicia. |
| `ADMIN_EMAIL` e `ADMIN_SENHA` | Administrador criado pelo seed |

## Execução local

```bash
docker compose up -d db   # PostgreSQL de desenvolvimento, na porta 5440
npm run migrate           # cria as tabelas
npm run seed              # disciplinas, metas iniciais e administrador
npm run dev               # servidor em http://localhost:3000, reiniciando a cada alteração
```

O seed pode ser rodado de novo sem duplicar dados. Para recriar o banco do zero: `npm run migrate:undo`, depois `npm run migrate` e `npm run seed`.

## Testes

Os testes automatizados usam um banco separado, que roda em memória e é apagado quando o contêiner para.

```bash
docker compose up -d db_teste   # PostgreSQL de testes, na porta 5434
npm test                        # aplica as migrations no banco de testes e roda os testes
```

O `.env.test` está no repositório porque só aponta para esse banco local. Os testes usam o runner nativo do Node (`node --test`) e o Supertest, e cada requisito, de RF-01 a RF-11, tem pelo menos um teste com o código do requisito no nome.

Os testes de aceitação foram feitos por 5 colegas na aplicação publicada, em 04 e 05/12/2026. Os relatos e as decisões estão em [laudos-recebidos.md](docs/testes/laudos-recebidos.md), e as correções, com evidências, no [laudo de qualidade](docs/testes/laudo-qualidade.pdf).

## Publicação

Web Service no Render, publicado a partir da branch `main`, com banco no Neon:

| Configuração | Valor |
| --- | --- |
| Build Command | `npm ci` |
| Start Command | `npm run migrate && npm run seed && node src/server.js` |
| Variáveis | `NODE_ENV=production`, `NODE_VERSION=22`, `DATABASE_URL` (do Neon), `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_SENHA` |

Cada envio para a `main` gera um novo deploy. As migrations e o seed rodam a cada início e não repetem o que já foi aplicado.

## Estrutura

```
src/
  config/        conexão com o banco e sessão de login
  models/        modelos Sequelize
  migrations/    esquema do banco
  seeders/       dados iniciais
  routes/        rotas
  controllers/   recebem a requisição e escolhem a tela
  services/      regras de negócio
  middlewares/   autenticação, perfil, limite de login e erros
  validators/    validação dos formulários
  views/         telas EJS
  public/        CSS e JavaScript do navegador
tests/           testes automatizados
specs/           constituição, spec, plano e tarefas
docs/            UML, banco, manual, testes e revisão da etapa 1
```

## Desenvolvimento orientado por especificação (SDD)

Toda funcionalidade nasce de uma especificação em `specs/`, nesta ordem:

1. `specs/constitution.md`: regras que valem para o projeto inteiro.
2. `specs/NNN-nome/spec.md`: o que será construído e por quê.
3. `specs/NNN-nome/plan.md`: como será construído.
4. `specs/NNN-nome/tasks.md`: tarefas pequenas e verificáveis.
5. Código e testes, que referenciam os requisitos da spec.
