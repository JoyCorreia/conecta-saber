# Laudos recebidos

Registro dos testes feitos por colegas na aplicação publicada (https://conecta-saber.onrender.com). O texto de cada testador está transcrito como foi enviado. A análise de cada ponto fica na seção "Classificação" (T38).

Laudos recebidos: 5 de 5, mais um teste extra (Rafael). Os laudos 4 e 5 e o extra vieram por WhatsApp em 04 e 05/12/2026 e estão guardados na íntegra em `docs/02.etapa2/laudos/laudos-1-a-3-recebidos.txt`, fora do Git.

## 1. Josiane Ferreira

| Campo | Relato |
| --- | --- |
| Data do teste | 05/12/2026 |
| O que testou | Área do voluntário |
| O que testou e não funcionou | Não recebi a notificação que preciso aguardar a liberação do adm. |
| Não testado | Área do aluno |

Comentários: "no teste achei a tela bem intuitiva e tudo funcionou bem. O único ponto que me deixou em duvida foi após o cadastro, não sabia oque devia fazer, por isso acho importante aparecer na tela que o cadastro está aguardando a liberação do adm. Gostaria tambem de ter um lugar aonde consigo ver oq já dei de aula e as que tenho disponível para dar."

## 2. Vinicius Ferreira David

| Campo | Relato |
| --- | --- |
| Data do teste | 05/12/2026 |
| O que testou | Área do aluno |
| O que testou e não funcionou | Aceita qualquer e-mail, mesmo que não coloque o @ |
| Não testado | Área do voluntário |

Comentários: "no teste foi bem tranquilo para fazer o meu cadastro e acessar a plataforma. Oque observei de "erro" é que aceita qualquer coisa que eu coloque como e-mail não precisa ser @ alguma coisa. E outro ponto que observei mesmo que eu coloco a matéria que eu tenho entese, ao entrar aparece todas as matérias que tem horário livre, e não da destaque na que eu tenho interesse"

## 3. Adalberto Guimarães Correia

| Campo | Relato |
| --- | --- |
| Data do teste | 05/12/2026 |
| O que testou e funcionou | Área do aluno |
| O que testou e não funcionou | (em branco) |
| Não testado | Faltou avisar o aluno quando tiver aula disponível para sua matéria de reforço |

Comentários: "Consegui acessar e fazer o meu cadastro tranquilo. Quando entrei n tinha nenhuma aula que eu pudesse me inscrever. Precisa de uma maneira de saber quando tiver alguma aula disponível"

## 4. Áulus B. Lustosa

| Campo | Relato |
| --- | --- |
| Data do teste | 05/12/2026 |
| O que testou e funcionou | Cadastro como aluno. Achou a aplicação funcional, a ideia bacana e a inscrição fácil. |
| O que testou e não funcionou | Nenhuma falha relatada. |
| Dúvidas e riscos levantados | Se o voluntário dá aula online; se o voluntário precisa ter formação; como filtrar predadores numa plataforma que liga adultos a crianças. |
| Não testado | Não informado. Cadastrou-se apenas como aluno. |

## 5. Maxwilliam Gomes

| Campo | Relato |
| --- | --- |
| Data do teste | 05/12/2026 |
| O que testou e funcionou | Cadastro como voluntário e as telas internas. |
| O que testou e não funcionou | Não há botão "Esqueci minha senha". O cadastro de voluntário não pede documentos. |
| Não testado | Não informado. Cadastrou-se apenas como voluntário. |
| Observações sobre a página inicial | Não menciona proteção de menores nem privacidade; os critérios para aprovar voluntários não são públicos; as matérias aparecem só como exemplo; não há depoimentos; os contadores zerados podem passar a impressão de projeto parado; o rodapé não tem contato, perguntas frequentes, termos de uso nem política de privacidade. |

Relato original repassado pela Joyce: "Maxwilliam percebeu que n tem botão de esqueci minha senha se cadastrou como voluntário para o teste e por dentro achou as aplicaçoes funcionais bem completas, todos os btões funcionando e só no cadastro do voluntário q por questões de segurança n pediu docmentos ou algo assim mas achou as funcionalidades bem completas"

O Maxwilliam Gomes que testou não é o colaborador do repositório e não participou do projeto (esclarecimento da Joyce).

## Teste extra: Rafael

| Campo | Relato |
| --- | --- |
| Data do teste | 04/12/2026 |
| Dúvida | Se só há Português e Matemática. |
| Sugestão | Incluir programação, como lógica e noções de linguagens. |

Sobrenome e detalhes do que testou ainda não informados, por isso o teste não entra entre os cinco do formulário.

## Classificação (T38)

Tipos: **falha** (o sistema contraria a spec), **usabilidade** (funciona como na spec, mas confundiu quem testou), **melhoria** (pedido novo, fora dos requisitos atuais) e **fora do escopo** (excluído na spec).

| Nº | Testador | Ponto relatado | Tipo | Análise | Decisão |
| --- | --- | --- | --- | --- | --- |
| L1 | Josiane | Não soube que o cadastro aguarda liberação do administrador | Usabilidade | A mensagem existe (RF-03), mas aparece só uma vez, no topo da tela de login, depois do cadastro. Em "Meus horários" há o aviso "Seu cadastro ainda está em análise". É fácil não ver a primeira e não saber que a segunda existe. | **Corrigir** (T39a): página "Cadastro recebido" com os próximos passos; RF-03 atualizado. |
| L2 | Josiane | Ver as aulas já dadas e os horários disponíveis | Usabilidade | Já existe: "Minhas sessões" mostra próximas e histórico (RF-07), e "Meus horários" lista os horários publicados (RF-06). Como o cadastro dela estava pendente, ela não pôde chegar a essas telas. | Não alterar. A explicação entra no laudo de qualidade. |
| L3 | Vinicius | E-mail aceito sem @ | Não reproduzido | Nos cadastros, o servidor recusa e-mail sem @ ("abc", "abc@", "abc.com" e "abc@x" são recusados) e o login usa o campo de e-mail do navegador. Falta saber o valor exato digitado e em qual tela. Hipótese: ele quis dizer que o sistema aceita um domínio inventado, como `nome@qualquercoisa.com`, o que é esperado porque não há confirmação por e-mail. | Perguntar ao testador |
| L4 | Vinicius | A busca não destaca as disciplinas de interesse do aluno | Melhoria | RF-07 diz que, sem disciplina escolhida, a busca lista todas. O cadastro já guarda as disciplinas de interesse, mas a busca não as usa. | **Corrigir** (T39b): sem filtro, a busca mostra primeiro as disciplinas de interesse; RF-07 atualizado. |
| L5 | Adalberto | Aviso quando surgir aula na disciplina do aluno | Fora do escopo (parcial) | Notificações por e-mail ou WhatsApp estão fora do escopo. Um aviso dentro do sistema seria requisito novo. | Não corrigir agora. Fica registrado como sugestão para uma próxima versão. |
| L6 | Áulus | Não ficou claro que as aulas são online | Usabilidade | A página diz "online", mas não em destaque. | **Corrigir** (T39c): destaque "Reforço escolar 100% online e gratuito" na capa; RF-01 atualizado. |
| L7 | Áulus, Maxwilliam | Os requisitos para aprovar um voluntário não são públicos | Melhoria | A aprovação manual existe (RF-05, Decisão 2), mas a página não diz o que é avaliado. | **Corrigir** (T39d): a seção "Segurança e privacidade" explica o que a equipe avalia na aprovação. |
| L8 | Áulus, Maxwilliam | A página não explica como os menores são protegidos | Melhoria (risco alto) | O sistema já tem aprovação manual de voluntários, consentimento do responsável para menores, sessões só online, link da sala visível só para os participantes e coleta mínima de dados. Nada disso aparece para o visitante. | **Corrigir** (T39d): seção "Segurança e privacidade" na página inicial; RF-01 atualizado. |
| L9 | Maxwilliam | O cadastro de voluntário não pede documentos nem antecedentes | Fora do escopo | Pedir documentos exigiria guardar dados sensíveis e conferir cada um, o que contraria a coleta mínima (constituição, seção 3). É uma limitação aceita, a registrar no laudo. | Não corrigir. A seção "Segurança e privacidade" explica por que documentos não são pedidos. |
| L10 | Maxwilliam | Não há "Esqueci minha senha" | Fora do escopo | A recuperação automática de senha está fora do escopo; por isso a senha é digitada duas vezes no cadastro (RF-02). | Não corrigir. Registrar no laudo. |
| L11 | Maxwilliam, Rafael | As matérias aparecem só como exemplo | Usabilidade | A lista de disciplinas existe no banco, mas a página inicial cita só Matemática e Português. | **Corrigir** (T39c): seção "Disciplinas oferecidas" com a lista do banco. |
| L12 | Maxwilliam | O rodapé não tem contato, perguntas frequentes, termos de uso nem política de privacidade | Melhoria | Não está nos requisitos. | **Corrigir em parte** (T39d): link "Segurança e privacidade" no rodapé de todas as páginas. Contato, perguntas frequentes e termos de uso ficam como sugestão futura. |
| L13 | Maxwilliam | Os contadores zerados passam a impressão de projeto parado | Não corrigir | Os indicadores são reais (RF-10, constituição, seção 5). Escondê-los contraria o objetivo de medir o impacto. | Não corrigir. Registrar no laudo. |
| L14 | Maxwilliam | Não há depoimentos | Melhoria | Depende de sessões realizadas e de autorização dos usuários. | Sugestão futura |
| L15 | Rafael | Incluir programação | Melhoria | Fora do foco do ODS 4 no reforço escolar. | Sugestão futura |

## Verificação do contador "Alunos atendidos" (07/12/2026)

- **Regra (RF-10):** aluno atendido é o aluno com pelo menos uma sessão marcada como **realizada** pelo voluntário, depois do fim do horário. Reserva, sessão agendada, falta e cancelamento não contam.
- **Teste automatizado:** `tests/indicadores.test.js` cria três alunos com sessões realizadas, faltas, canceladas e agendadas e confere que só os dois com sessão realizada contam, cada um uma única vez. O teste passa.
- **Site publicado (consulta em 07/12/2026):** voluntários aprovados = 8, alunos atendidos = 0, sessões realizadas = 0. Os números são coerentes: nenhuma sessão foi registrada como realizada até agora, e por isso nenhum aluno conta como atendido. O Adalberto relatou que não havia horário disponível quando entrou.
- **Para ver o contador subir na URL pública:** um voluntário aprovado publica um horário de 30 minutos que comece em breve, um aluno reserva, e depois do fim do horário o voluntário clica em "Sim, foi realizada" em "A sessão aconteceu?" em "Minhas sessões". Os indicadores da página inicial passam a mostrar 1 aluno atendido e 1 sessão realizada.
