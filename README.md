# Conecta Saber

Plataforma web da campanha Conecta Saber (ODS 4 – Educação de Qualidade), que conecta voluntários a alunos que precisam de reforço escolar gratuito.

Projeto Integrador Transdisciplinar de Engenharia de Software II.

## Stack

Node.js, Express, EJS e Sequelize com PostgreSQL, no padrão MVC. Hospedagem prevista: Render (aplicação) e Neon (banco de dados).

## Desenvolvimento orientado por especificação (SDD)

Toda funcionalidade nasce de uma especificação em `specs/`, nesta ordem:

1. `specs/constitution.md`: regras que valem para o projeto inteiro.
2. `specs/NNN-nome/spec.md`: o que será construído e por quê.
3. `specs/NNN-nome/plan.md`: como será construído.
4. `specs/NNN-nome/tasks.md`: tarefas pequenas e verificáveis.
5. Código e testes, que referenciam os requisitos da spec.
