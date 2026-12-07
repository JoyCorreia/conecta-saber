# Revisão da etapa 1

A situação 1 da etapa 2 pede para revisar o planejamento feito no Projeto Integrador I antes de executá-lo, num ciclo de melhoria contínua. Este documento registra essa revisão: o que a proposta da etapa 1 previa, o que foi construído, o que mudou e por quê.

A proposta original é o formulário preenchido da etapa 1. Ele não fica no repositório porque contém dados pessoais.

## O que a proposta previa

- **Objetivo:** sensibilizar a comunidade sobre a educação de qualidade (ODS 4) com a campanha Conecta Saber, apoiada por uma plataforma web que conecta voluntários a alunos que precisam de reforço escolar gratuito.
- **Metodologia:** pesquisa-ação combinada ao Scrum, com sprints de duas semanas, validação junto aos usuários e acompanhamento por indicadores.
- **Tempo:** 16 semanas.
- **Procedimento:** pesquisa sobre o ODS 4; levantamento de requisitos com pais, alunos e possíveis voluntários; UML e banco no Draw.io; protótipo no Figma; desenvolvimento em MVC (Node.js, Express e PostgreSQL), com código no GitHub e tarefas no Trello; testes com usuários e publicação; divulgação com peças no Canva e QR code; acompanhamento dos indicadores.
- **Resultado esperado:** a plataforma publicada, com página da campanha, cadastro de alunos e voluntários, agendamento de sessões de reforço e painel de indicadores. Metas para os três primeiros meses: 15 voluntários, 40 alunos atendidos, 60 sessões realizadas e alcance de 1.000 pessoas nas redes sociais.

## Comparativo entre proposta e sistema

| Item da proposta | Como ficou no sistema | Situação |
| --- | --- | --- |
| Página da campanha | Página inicial aberta, com a campanha, o ODS 4, as chamadas para os cadastros e os indicadores (RF-01) | Mantido |
| Cadastro de alunos | Cadastro com série, disciplinas de interesse e, para menores de 18 anos, dados e consentimento do responsável (RF-02, LGPD art. 14) | Mantido, com o consentimento acrescentado |
| Cadastro de voluntários | Cadastro com apresentação e disciplinas; o voluntário começa pendente (RF-03) | Mantido |
| Não previsto | Aprovação manual dos voluntários pelo administrador antes de publicarem horários (RF-05) | Acrescentado, porque há contato com menores |
| Não detalhado | Login e logout com e-mail e senha, e acesso por perfil (RF-04) | Detalhado na spec |
| Agendamento de sessões | O voluntário publica horários, o aluno busca e reserva (RF-06, RF-07) | Mantido |
| Formato das sessões não definido | Sessões só online, por link externo, como Google Meet | Decidido na spec: dispensa endereço e reduz a exposição de menores |
| Não previsto | Cancelamento de sessão e registro de sessão realizada ou de falta do aluno (RF-08, RF-09) | Acrescentado, porque os indicadores dependem de saber quais sessões aconteceram |
| Painel de indicadores | Voluntários, alunos atendidos, sessões realizadas e alcance, cada um comparado à meta (RF-10) | Mantido |
| Meta de "15 voluntários cadastrados" | O painel conta voluntários **aprovados** | Alterado: só o voluntário aprovado pode dar aulas |
| Metas fixas | Metas iniciais gravadas pelo seed e editáveis pelo administrador (RF-11) | Alterado para permitir ajustes |
| Alcance nas redes sociais | Informado manualmente pelo administrador (RF-11) | Alterado: integração com redes sociais ficou fora do escopo |
| Node.js, Express e PostgreSQL em MVC | Mantidos, com EJS nas telas, Sequelize no acesso ao banco e Bootstrap no layout | Mantido |
| Publicação online | Render (aplicação) e Neon (banco), em HTTPS: https://conecta-saber.onrender.com (RNF-04) | Mantido |
| Código no GitHub | https://github.com/JoyCorreia/conecta-saber, com código e documentação juntos | Mantido |
| Tarefas no Trello | Tarefas em `specs/001-plataforma-mvp/tasks.md`, versionadas com o código | Alterado: o Trello não foi usado |
| UML: casos de uso e classes | Casos de uso, classes, sequência da reserva e atividades em `docs/modelagem/` | Ampliado |
| Banco: modelos conceitual, lógico e físico | Modelos, projeto físico e dicionário de dados em `docs/banco/` | Mantido |
| Protótipo no Figma | Protótipo revisado | Mantido |
| Pesquisa sobre o ODS 4 e conversas com pais, alunos e voluntários | Não foram feitas. Os requisitos vieram da própria proposta e foram detalhados na spec | Não realizado |
| Testes com usuários | Testes de 5 colegas na aplicação publicada (situação 3), além dos testes automatizados (`npm test`) | Mantido, com testes automatizados acrescentados |
| Divulgação com Canva e QR code e acompanhamento por três meses | Não fazem parte do período da etapa 2 | Não realizado nesta etapa |

O que ficou fora do escopo está em `specs/001-plataforma-mvp/spec.md`, na seção "Fora do escopo": videochamada própria, pagamentos, chat, notificações, integração com redes sociais e recuperação automática de senha.

## Mudança de metodologia

A pesquisa-ação com Scrum deu lugar a um desenvolvimento guiado por especificação: primeiro a constituição do projeto (`specs/constitution.md`), depois a spec com os requisitos numerados (RF-01 a RF-11), o plano técnico e a lista de tarefas. Cada tarefa cita o requisito que atende e diz como será verificada, e nenhum código foi escrito sem requisito correspondente.

As sprints continuaram curtas e incrementais, mas a validação junto aos usuários, que na proposta acontecia ao longo das sprints, ficou concentrada nos testes com os colegas, no fim (situação 3).

## Mudança de cronograma

### Da proposta para o plano

A proposta previa 16 semanas. O prazo da etapa 2 é 30/11/2026, então o plano de 01/11 encurtou tudo para quatro semanas, com sprints de poucos dias.

| Fase da proposta | Duração prevista |
| --- | --- |
| Pesquisa e diagnóstico | 2 semanas |
| Requisitos e modelagem UML | 2 semanas |
| Protótipo de telas | 2 semanas |
| Desenvolvimento da plataforma | 6 semanas |
| Testes e correções | 2 semanas |
| Lançamento e divulgação da campanha | 2 semanas |

### Planejado e realizado

As datas realizadas vêm do histórico de commits.

| Sprint | Planejado | Realizado |
| --- | --- | --- |
| 1: base do projeto e página da campanha | 02 a 04/11 | Concluída em 01/11 |
| 2: cadastros, login e aprovação de voluntários | 05 a 08/11 | Concluída em 08/11 |
| 3: horários, agendamento, cancelamento e registro | 09 a 12/11 | Concluída em 08/11, antes do previsto |
| 4: painel, administração da campanha e publicação | 13 a 15/11 | Código concluído em 23/11; publicação em 29/11 |
| 5: UML, banco, manual, template do laudo e vídeo | 16 a 19/11 | UML em 23/11; banco, manual e template do laudo em 29/11; vídeo narrado em gravação em 07/12 |
| 6: testes com colegas, correções, laudo e vídeo das correções | 20 a 27/11 | Testes em 04 e 05/12; correções, publicação e laudo em 07/12; vídeo das correções em gravação |

A publicação, que era o marco fixo de 15/11, aconteceu em 29/11. Com isso, o risco previsto no plano se concretizou: o atraso empurrou os testes com os colegas e as correções para depois do previsto. Os testes aconteceram em 04 e 05/12, e as correções e o laudo, em 07/12.

## Críticas de colegas

A situação 1 sugere pedir a crítica de colegas sobre a solução antes de implementá-la. Isso não foi feito nesta revisão. A avaliação dos colegas aconteceu nos testes da situação 3, em 04 e 05/12/2026, registrados em `docs/testes/laudos-recebidos.md` e no laudo de qualidade.

## Documentos revisados

| Documento | Revisão |
| --- | --- |
| Escopo | Requisitos detalhados na spec, com critérios de aceitação, decisões e o que fica fora do escopo |
| UML | Diagramas refeitos a partir do código final, com sequência e atividades acrescentados (`docs/modelagem/`) |
| Banco de dados | Modelos conceitual e lógico, projeto físico e dicionário feitos a partir do diagrama de classes (`docs/banco/`) |
| Interface | Protótipo revisado no Figma; telas do sistema revisadas em celular, por teclado e nos textos (tarefa T24) |
| Cronograma | Encurtado para o prazo da etapa 2, com o realizado registrado acima |
