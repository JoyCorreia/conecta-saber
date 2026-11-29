# Banco de dados

Documentação do banco do Conecta Saber, do modelo conceitual ao dicionário de dados. O projeto parte do diagrama de classes de persistência em [`docs/modelagem/classes.png`](../modelagem/classes.png). O esquema executável fica nas migrations de `src/migrations/`.

| Artefato | Onde está |
| --- | --- |
| Modelo conceitual | [conceitual.drawio](conceitual.drawio) e [conceitual.png](conceitual.png), seção [Modelo conceitual](#modelo-conceitual) |
| Modelo lógico normalizado | [logico.drawio](logico.drawio) e [logico.png](logico.png), seção [Modelo lógico](#modelo-lógico) |
| Projeto físico | Seção [Projeto físico](#projeto-físico) e as migrations em `src/migrations/` |
| Dicionário de dados | Seção [Dicionário de dados](#dicionário-de-dados) |

Os arquivos `.drawio` são a fonte e abrem no aplicativo draw.io ou em [app.diagrams.net](https://app.diagrams.net). Ao editar um diagrama, exporte o PNG de novo. Ao mudar uma migration, atualize este documento junto.

## Modelo conceitual

![Modelo conceitual](conceitual.png)

Notação entidade-relacionamento: retângulos são entidades, losangos são relacionamentos, e o atributo sublinhado é o identificador. O par `(mínimo,máximo)` junto de uma entidade diz quantas ocorrências dela se ligam a uma ocorrência da outra ponta. Por exemplo, cada horário tem `(1,1)` voluntário, e cada voluntário publica `(0,N)` horários.

| Entidade | O que representa |
| --- | --- |
| USUÁRIO | Qualquer pessoa com login. Especializa-se em aluno, voluntário ou administrador (especialização total e disjunta, pelo perfil). |
| ALUNO | Estudante que procura reforço escolar (RF-02). Menores de 18 anos têm responsável e consentimento registrados (LGPD, art. 14). |
| VOLUNTÁRIO | Pessoa que oferece aulas (RF-03). Só publica horários depois de aprovada pelo administrador (RF-05). |
| ADMINISTRADOR | Aprova voluntários e mantém as metas (RF-05, RF-11). Não tem atributos próprios. |
| DISCIPLINA | Matéria escolar, como Matemática ou Português. |
| HORÁRIO | Horário publicado por um voluntário, em uma disciplina, com link da sala online (RF-06). |
| SESSÃO | Reserva de um horário por um aluno, com o andamento: agendada, realizada, falta ou cancelada (RF-07 a RF-09). |
| CAMPANHA | Metas e alcance da campanha mostrados no painel (RF-10, RF-11). Tem uma única ocorrência. |

| Relacionamento | Cardinalidade | Regra |
| --- | --- | --- |
| ALUNO tem interesse em DISCIPLINA | N:N | O aluno escolhe pelo menos uma disciplina no cadastro. |
| VOLUNTÁRIO ensina DISCIPLINA | N:N | O voluntário escolhe pelo menos uma disciplina no cadastro. |
| VOLUNTÁRIO publica HORÁRIO | 1:N | Horários ativos do mesmo voluntário não se sobrepõem. |
| DISCIPLINA classifica HORÁRIO | 1:N | Todo horário é de uma disciplina. |
| ALUNO reserva SESSÃO | 1:N | O aluno pode ter várias sessões ao longo da campanha. |
| SESSÃO refere-se a HORÁRIO | N:1 | Um horário tem no máximo uma sessão que não esteja cancelada. |

SESSÃO poderia ser um relacionamento N:N entre ALUNO e HORÁRIO. Ela virou entidade porque tem identidade e ciclo de vida próprios: um horário cancelado pode ser reservado de novo, e as duas reservas ficam no histórico.

## Modelo lógico

![Modelo lógico](logico.png)

### Esquema relacional

Chave primária sublinhada; `→` indica chave estrangeira e a tabela referenciada.

- usuarios (<u>id</u>, nome, email, senha_hash, perfil, criado_em)
- alunos (<u>usuario_id</u> → usuarios, data_nascimento, serie, responsavel_nome, responsavel_email, consentimento_em)
- voluntarios (<u>usuario_id</u> → usuarios, apresentacao, status, avaliado_em)
- disciplinas (<u>id</u>, nome)
- aluno_disciplinas (<u>aluno_id</u> → alunos, <u>disciplina_id</u> → disciplinas)
- voluntario_disciplinas (<u>voluntario_id</u> → voluntarios, <u>disciplina_id</u> → disciplinas)
- horarios (<u>id</u>, voluntario_id → voluntarios, disciplina_id → disciplinas, inicio, duracao_min, fim, link_sala, ativo)
- sessoes (<u>id</u>, horario_id → horarios, aluno_id → alunos, status, criado_em)
- campanha (<u>id</u>, meta_voluntarios, meta_alunos, meta_sessoes, meta_alcance, alcance_atual, atualizado_em)
- session (<u>sid</u>, sess, expire), tabela técnica do login

### Do conceitual para o lógico

- **Especialização de USUÁRIO:** aluno e voluntário têm atributos próprios e viraram tabelas cuja chave primária é também chave estrangeira para `usuarios`. O administrador não tem atributos próprios, então fica só em `usuarios`, com `perfil = 'admin'`. A coluna `perfil` diz qual especialização vale para cada usuário.
- **Relacionamentos N:N:** viraram as tabelas associativas `aluno_disciplinas` e `voluntario_disciplinas`, com chave primária composta.
- **Relacionamentos 1:N:** a chave estrangeira fica do lado N (`horarios.voluntario_id`, `horarios.disciplina_id`, `sessoes.horario_id`, `sessoes.aluno_id`).
- **CAMPANHA:** tabela de uma linha só, garantida por `CHECK (id = 1)`.
- **session:** não vem do modelo conceitual. É exigida pelo `connect-pg-simple` para guardar o login (RF-04) e foi criada por migration para ficar versionada com o restante do esquema.

O diagrama lógico mostra o que o banco garante. O mínimo de uma disciplina por aluno ou voluntário é validado no cadastro, por isso aparece como `(1,N)` no conceitual e como `0..N` no lógico.

### Normalização

- **1FN:** todos os valores são atômicos. As disciplinas de alunos e voluntários, que são multivaloradas, ficaram em tabelas associativas, e não em listas dentro de uma coluna.
- **2FN:** as únicas chaves compostas são as das tabelas associativas, que não têm atributos fora da chave. As demais tabelas têm chave simples, então não há dependência parcial.
- **3FN:** nenhum atributo não chave depende de outro atributo não chave, com uma exceção intencional, explicada abaixo.

**Desnormalização controlada em `horarios.fim`.** O fim é derivado de `inicio + duracao_min` e, pela 3FN, não precisaria ser gravado. Ele é gravado porque a restrição `horarios_sem_sobreposicao` e as buscas por horários futuros usam o intervalo `inicio`–`fim` diretamente. Também não pode ser uma coluna gerada (`GENERATED`), porque, no PostgreSQL, somar um intervalo a um `TIMESTAMPTZ` não é uma operação imutável. A coerência é mantida pelo hook `beforeValidate` do modelo `Horario`, que sempre recalcula o fim, e pelo `CHECK (fim > inicio)`.

**Dados do responsável em `alunos`.** Cada aluno menor tem um único responsável, que não é cadastrado nem consultado por conta própria. Uma tabela separada não evitaria repetição e acrescentaria uma junção, por isso nome e e-mail do responsável ficam como colunas opcionais do aluno.

## Projeto físico

### Ambiente

| Item | Valor |
| --- | --- |
| SGBD | PostgreSQL 17 no desenvolvimento e nos testes (Docker Compose); Neon em produção |
| Extensão | `btree_gist`, para a restrição de não sobreposição. O Neon aceitou a extensão na primeira publicação (29/11/2026). |
| Conexão em produção | SSL obrigatório |
| Criação do esquema | `npm run migrate` (Sequelize CLI), na ordem dos arquivos de `src/migrations/` |
| Dados iniciais | `npm run seed`: 6 disciplinas, a linha da campanha com as metas iniciais e o usuário administrador (de `ADMIN_EMAIL` e `ADMIN_SENHA`). É idempotente e roda a cada deploy. |

| Migration | O que cria |
| --- | --- |
| `20261101000000-esquema-inicial.js` | Extensão `btree_gist` e as tabelas do domínio, com restrições e índices |
| `20261108000000-sessao.js` | Tabela `session` e o índice `session_expire` |

### Tipos de dados

- **Chaves:** `SERIAL` (inteiro com sequência) nas tabelas com chave própria; `SMALLINT` em `campanha`, que tem uma linha.
- **Textos:** `VARCHAR(n)` com os mesmos limites das validações dos formulários (nome 120, e-mail 160, link 500). `TEXT` só na apresentação do voluntário, limitada a 1.000 caracteres pela validação.
- **Datas e horas:** `TIMESTAMPTZ` em todos os instantes, para comparar horários sem depender do fuso do servidor. A aplicação mostra tudo no fuso `America/Sao_Paulo`. `DATE` na data de nascimento, que não tem hora.
- **Valores fechados:** `VARCHAR` com `CHECK ... IN (...)`, em vez de `ENUM`, para que acrescentar um valor seja só trocar a restrição.

### Restrições de integridade

| Restrição | Tabela | Regra garantida |
| --- | --- | --- |
| `UNIQUE (email)` | usuarios | Um cadastro por e-mail (RF-02, RF-03) |
| `CHECK perfil IN (...)` | usuarios | Perfil é aluno, voluntario ou admin |
| `CHECK status IN (...)` | voluntarios | Status é pendente, aprovado ou recusado (RF-05) |
| `UNIQUE (nome)` | disciplinas | Disciplinas sem repetição |
| `CHECK (duracao_min > 0)` e `CHECK (fim > inicio)` | horarios | Horário com duração positiva |
| `CHECK (link_sala LIKE 'https://%')` | horarios | Link da sala sempre em HTTPS (RF-06) |
| `horarios_sem_sobreposicao`: `EXCLUDE USING gist (voluntario_id WITH =, tstzrange(inicio, fim) WITH &&) WHERE (ativo)` | horarios | Horários ativos do mesmo voluntário não se sobrepõem (RF-06) |
| `CHECK status IN (...)` | sessoes | Status é agendada, realizada, falta ou cancelada (RF-07 a RF-09) |
| `sessoes_uma_reserva_por_horario`: índice único em `horario_id` `WHERE status <> 'cancelada'` | sessoes | Um horário tem no máximo uma reserva válida, mesmo com reservas simultâneas (RF-07) |
| `CHECK (id = 1)` | campanha | A campanha tem uma única linha |
| `CHECK (... >= 0)` nas metas e no alcance | campanha | Metas e alcance não negativos (RF-11) |

### Chaves estrangeiras e exclusão

| Chave estrangeira | Referencia | Ao excluir a linha referenciada |
| --- | --- | --- |
| `alunos.usuario_id` | `usuarios.id` | `CASCADE`: remove o aluno |
| `voluntarios.usuario_id` | `usuarios.id` | `CASCADE`: remove o voluntário |
| `aluno_disciplinas.aluno_id` | `alunos.usuario_id` | `CASCADE`: remove os interesses |
| `voluntario_disciplinas.voluntario_id` | `voluntarios.usuario_id` | `CASCADE`: remove as disciplinas ensinadas |
| `aluno_disciplinas.disciplina_id`, `voluntario_disciplinas.disciplina_id`, `horarios.disciplina_id` | `disciplinas.id` | Bloqueia (padrão `NO ACTION`) |
| `horarios.voluntario_id` | `voluntarios.usuario_id` | Bloqueia: voluntário com horários não é apagado |
| `sessoes.horario_id` | `horarios.id` | Bloqueia: o histórico de sessões é preservado |
| `sessoes.aluno_id` | `alunos.usuario_id` | Bloqueia: o histórico de sessões é preservado |

A aplicação não apaga horários: ao remover um horário, ela marca `ativo = false` (RF-06).

### Índices

Além dos índices criados automaticamente pelas chaves primárias, pelas restrições `UNIQUE` e pela restrição `EXCLUDE`:

| Índice | Tabela e colunas | Uso |
| --- | --- | --- |
| `horarios_disciplina_inicio` | `horarios (disciplina_id, inicio) WHERE ativo` | Busca de horários disponíveis por disciplina (RF-07) |
| `sessoes_uma_reserva_por_horario` | `sessoes (horario_id) WHERE status <> 'cancelada'` (único) | Garante uma reserva válida por horário |
| `sessoes_aluno` | `sessoes (aluno_id)` | Lista "Minhas sessões" do aluno |
| `session_expire` | `session (expire)` | Limpeza periódica de logins expirados |

## Dicionário de dados

Em **Nulo**, "Não" quer dizer `NOT NULL`. Em **Chave**: PK é chave primária, FK é chave estrangeira e UQ é valor único.

### usuarios

Uma linha por pessoa com login.

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | SERIAL | Não | sequência | PK | | Identificador do usuário |
| `nome` | VARCHAR(120) | Não | | | 2 a 120 caracteres (validação) | Nome completo |
| `email` | VARCHAR(160) | Não | | UQ | Gravado em minúsculas | E-mail usado no login |
| `senha_hash` | VARCHAR(100) | Não | | | Hash bcrypt, custo 12 | Senha cifrada; a senha em texto nunca é gravada |
| `perfil` | VARCHAR(12) | Não | | | `aluno`, `voluntario` ou `admin` | Define as telas que o usuário acessa |
| `criado_em` | TIMESTAMPTZ | Não | `now()` | | | Data e hora do cadastro |

### alunos

Dados próprios do aluno (RF-02).

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `usuario_id` | INTEGER | Não | | PK, FK → `usuarios.id` | `ON DELETE CASCADE` | Usuário que é este aluno |
| `data_nascimento` | DATE | Não | | | Entre 1900 e hoje (validação) | Usada para saber se o aluno é menor de 18 anos |
| `serie` | VARCHAR(40) | Não | | | Uma das séries da lista: 1º ao 9º ano do Fundamental, 1ª à 3ª série do Médio ou EJA | Série ou etapa escolar |
| `responsavel_nome` | VARCHAR(120) | Sim | | | Obrigatório para menores de 18 anos (service) | Nome do responsável legal |
| `responsavel_email` | VARCHAR(160) | Sim | | | Obrigatório para menores de 18 anos (service) | E-mail do responsável legal |
| `consentimento_em` | TIMESTAMPTZ | Sim | | | Preenchido só para menores | Quando o consentimento do responsável foi registrado (LGPD, art. 14) |

### voluntarios

Dados próprios do voluntário (RF-03, RF-05).

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `usuario_id` | INTEGER | Não | | PK, FK → `usuarios.id` | `ON DELETE CASCADE` | Usuário que é este voluntário |
| `apresentacao` | TEXT | Não | | | 30 a 1.000 caracteres (validação) | Texto que o administrador lê para aprovar |
| `status` | VARCHAR(10) | Não | `'pendente'` | | `pendente`, `aprovado` ou `recusado` | Situação da aprovação; só o aprovado publica horários |
| `avaliado_em` | TIMESTAMPTZ | Sim | | | | Quando o administrador aprovou ou recusou |

### disciplinas

Lista de matérias, preenchida pelo seed: Matemática, Português, Ciências, História, Geografia e Inglês.

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | SERIAL | Não | sequência | PK | | Identificador da disciplina |
| `nome` | VARCHAR(60) | Não | | UQ | | Nome exibido nos formulários e nas buscas |

### aluno_disciplinas

Disciplinas em que cada aluno tem interesse.

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `aluno_id` | INTEGER | Não | | PK, FK → `alunos.usuario_id` | `ON DELETE CASCADE` | Aluno |
| `disciplina_id` | INTEGER | Não | | PK, FK → `disciplinas.id` | | Disciplina de interesse |

### voluntario_disciplinas

Disciplinas que cada voluntário ensina.

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `voluntario_id` | INTEGER | Não | | PK, FK → `voluntarios.usuario_id` | `ON DELETE CASCADE` | Voluntário |
| `disciplina_id` | INTEGER | Não | | PK, FK → `disciplinas.id` | | Disciplina ensinada |

### horarios

Horários publicados pelos voluntários (RF-06).

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | SERIAL | Não | sequência | PK | | Identificador do horário |
| `voluntario_id` | INTEGER | Não | | FK → `voluntarios.usuario_id` | Voluntário aprovado (service) | Quem dá a aula |
| `disciplina_id` | INTEGER | Não | | FK → `disciplinas.id` | Uma das disciplinas do voluntário (service) | Disciplina da aula |
| `inicio` | TIMESTAMPTZ | Não | | | No futuro (service) | Data e hora de início |
| `duracao_min` | INTEGER | Não | | | `> 0`; 30, 45, 60, 90 ou 120 (validação) | Duração em minutos |
| `fim` | TIMESTAMPTZ | Não | | | `> inicio`; calculado como `inicio + duracao_min` | Data e hora de término, gravada para a restrição de sobreposição |
| `link_sala` | VARCHAR(500) | Não | | | Começa com `https://` | Link da sala online, como Google Meet |
| `ativo` | BOOLEAN | Não | `true` | | | `false` quando o voluntário remove o horário |

### sessoes

Reservas de horários pelos alunos (RF-07 a RF-09).

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | SERIAL | Não | sequência | PK | | Identificador da sessão |
| `horario_id` | INTEGER | Não | | FK → `horarios.id` | Única entre as sessões não canceladas | Horário reservado |
| `aluno_id` | INTEGER | Não | | FK → `alunos.usuario_id` | | Aluno que reservou |
| `status` | VARCHAR(10) | Não | `'agendada'` | | `agendada`, `realizada`, `falta` ou `cancelada` | Andamento; só `realizada` conta nos indicadores (RF-10) |
| `criado_em` | TIMESTAMPTZ | Não | `now()` | | | Data e hora da reserva |

### campanha

Metas e alcance da campanha, em uma única linha (RF-10, RF-11). O seed grava as metas iniciais: 15 voluntários, 40 alunos, 60 sessões e alcance de 1.000.

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | SMALLINT | Não | `1` | PK | `= 1` | Garante uma linha só |
| `meta_voluntarios` | INTEGER | Não | | | `>= 0`; até 1.000.000.000 (validação) | Meta de voluntários aprovados |
| `meta_alunos` | INTEGER | Não | | | `>= 0`; até 1.000.000.000 (validação) | Meta de alunos atendidos |
| `meta_sessoes` | INTEGER | Não | | | `>= 0`; até 1.000.000.000 (validação) | Meta de sessões realizadas |
| `meta_alcance` | INTEGER | Não | | | `>= 0`; até 1.000.000.000 (validação) | Meta de alcance nas redes sociais |
| `alcance_atual` | INTEGER | Não | `0` | | `>= 0`; até 1.000.000.000 (validação) | Alcance atual, informado pelo administrador |
| `atualizado_em` | TIMESTAMPTZ | Não | `now()` | | | Última alteração das metas ou do alcance |

### session

Tabela técnica do `connect-pg-simple`, que guarda os logins ativos (RF-04).

| Coluna | Tipo | Nulo | Padrão | Chave | Restrição | Descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `sid` | VARCHAR | Não | | PK | | Identificador da sessão de login, enviado no cookie |
| `sess` | JSON | Não | | | | Dados da sessão: id, nome e perfil do usuário logado e as mensagens de aviso entre uma página e outra |
| `expire` | TIMESTAMP(6) | Não | | | | Quando a sessão expira; as expiradas são apagadas a cada 15 minutos |
