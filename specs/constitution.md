# Constituição do projeto

Regras que valem para todas as specs. Uma spec não pode contrariá-las; para mudar uma regra, altere este arquivo primeiro.

## 1. Escopo

O sistema entrega o que a proposta da etapa 1 prometeu: página da campanha, cadastro de alunos e voluntários, agendamento de sessões de reforço e painel de indicadores. Funcionalidades fora disso exigem justificativa registrada na spec.

## 2. Stack

- Node.js, Express, EJS e Sequelize em MVC.
- PostgreSQL, com o esquema versionado em migrations.
- Hospedagem em serviços com plano gratuito (Render e Neon).
- Só entra dependência nova quando resolver um requisito da spec.

## 3. Proteção de dados

- O público inclui menores de idade: o sistema coleta o mínimo de dados e não exibe dados pessoais publicamente.
- Cadastro de menor exige consentimento do responsável (LGPD, art. 14).
- Senhas são guardadas apenas como hash, e segredos ficam em variáveis de ambiente, nunca no repositório.

## 4. Qualidade

- Cada requisito funcional tem critérios de aceite verificáveis e pelo menos um teste.
- Regras de negócio são validadas no servidor, não só no navegador.
- Rotas restritas verificam autenticação e perfil.
- As telas funcionam em celular e seguem boas práticas de acessibilidade.

## 5. Honestidade dos dados

Dados de demonstração ficam identificados como tal. Resultados de testes, laudos e indicadores da campanha vêm de fatos reais; falhas encontradas são registradas, não escondidas.

## 6. Rastreabilidade

Cada mudança aponta para um requisito (`RF-xx`) ou correção. Código, documentação e diagramas ficam no mesmo repositório Git.
