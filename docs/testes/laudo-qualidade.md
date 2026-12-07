# Laudo de qualidade: Conecta Saber

| Item | Informação |
| --- | --- |
| Sistema | Conecta Saber, plataforma de reforço escolar gratuito da campanha pelo ODS 4 |
| Aplicação publicada | https://conecta-saber.onrender.com |
| Repositório | https://github.com/JoyCorreia/conecta-saber |
| Responsável | Joyce Eli Ferreira Correia |
| Testes com colegas | 04 e 05/12/2026 |
| Correções e verificação | 07/12/2026 |

## 1. Como a avaliação foi feita

1. Cinco colegas usaram a aplicação publicada, com dados fictícios, e relataram o que funcionou, o que não funcionou e o que não testaram. Um sexto colega (Rafael) mandou uma sugestão, registrada como teste extra.
2. Cada ponto relatado recebeu um número (L1 a L15) e foi conferido no código e na aplicação. Depois foi classificado como **falha** (o sistema contraria a spec), **usabilidade** (funciona como na spec, mas confundiu quem testou), **melhoria** (pedido novo) ou **fora do escopo** (excluído na spec).
3. Cada correção seguiu o mesmo processo: atualizar o requisito na spec, alterar o código, criar um teste automatizado, rodar a suíte completa e publicar. Depois da publicação, a correção foi conferida na URL pública.
4. Os relatos completos estão em `docs/testes/laudos-recebidos.md`.

## 2. Resumo dos testes

| Testador | Data | Perfil testado | Resultado geral |
| --- | --- | --- | --- |
| Josiane Ferreira | 05/12/2026 | Voluntário | Achou a tela intuitiva. Não soube que o cadastro aguardava aprovação. |
| Vinicius Ferreira David | 05/12/2026 | Aluno | Cadastro e acesso tranquilos. Relatou e-mail aceito sem @ e falta de destaque para as matérias de interesse. |
| Adalberto Guimarães Correia | 05/12/2026 | Aluno | Cadastro tranquilo. Não havia aula disponível e quer ser avisado quando houver. |
| Áulus B. Lustosa | 05/12/2026 | Aluno | Achou a aplicação funcional e a inscrição fácil. Perguntou sobre aulas online, formação dos voluntários e proteção de menores. |
| Maxwilliam Gomes | 05/12/2026 | Voluntário | Achou as funcionalidades completas e os botões funcionando. Notou a falta de "Esqueci minha senha" e de pedido de documentos. |

Nenhum testador relatou tela quebrada, mensagem de erro do sistema ou perda de dados.

## 3. Pontos encontrados e decisões

| Nº | Testador | Ponto relatado | Tipo | Decisão |
| --- | --- | --- | --- | --- |
| L1 | Josiane | Não soube que o cadastro aguardava aprovação do administrador | Usabilidade | Corrigido |
| L2 | Josiane | Quer ver as aulas dadas e os horários disponíveis | Usabilidade | Já existe; explicado |
| L3 | Vinicius | E-mail aceito sem @ | Não reproduzido | Aguardando detalhes |
| L4 | Vinicius | A busca não destaca as disciplinas de interesse | Melhoria | Corrigido |
| L5 | Adalberto | Aviso quando surgir aula na disciplina do aluno | Fora do escopo | Sugestão futura |
| L6 | Áulus | Não fica claro que as aulas são online | Usabilidade | Corrigido |
| L7 | Áulus, Maxwilliam | Requisitos para aprovar voluntários não são públicos | Melhoria | Corrigido |
| L8 | Áulus, Maxwilliam | A página não explica como os menores são protegidos | Melhoria (risco alto) | Corrigido |
| L9 | Maxwilliam | O cadastro de voluntário não pede documentos | Fora do escopo | Limitação aceita; explicada no site |
| L10 | Maxwilliam | Não há "Esqueci minha senha" | Fora do escopo | Limitação aceita |
| L11 | Maxwilliam, Rafael | As matérias aparecem só como exemplo | Usabilidade | Corrigido |
| L12 | Maxwilliam | Rodapé sem contato nem política de privacidade | Melhoria | Corrigido em parte |
| L13 | Maxwilliam | Contadores zerados passam impressão de projeto parado | Opinião | Mantido |
| L14 | Maxwilliam | Não há depoimentos | Melhoria | Sugestão futura |
| L15 | Rafael | Incluir programação | Melhoria | Sugestão futura |

## 4. Correções realizadas

Todas as correções foram publicadas em 07/12/2026 e conferidas na URL pública. Os prints de "antes" foram tirados da versão anterior às correções (commit `0324213`), executada no ambiente local com dados de demonstração. Os de "depois" foram tirados da versão corrigida, no ambiente local ou no site publicado, como indicado em cada figura.

### L1: aviso de cadastro em análise (RF-03)

- **Problema:** depois do cadastro, o voluntário ia para a tela de login, e o aviso de aprovação pendente aparecia uma única vez, numa faixa no topo da página. A testadora não viu o aviso e não soube o que fazer.
- **Correção:** o voluntário agora vai para a página "Cadastro recebido", que diz em destaque que o cadastro aguarda a aprovação do administrador e lista os próximos passos. O aviso em "Meus horários" também ficou mais claro.
- **Teste automatizado:** "RF-03 (L1): depois do cadastro, a página avisa que falta a aprovação e explica os próximos passos".
- **Commit:** `db93619`.

![Figura 1: antes. Depois do cadastro, o aviso aparece só no topo da tela de login.](evidencias/01-L1-antes-cadastro-voluntario.png)

![Figura 2: depois. Página "Cadastro recebido" com o aviso e os próximos passos (ambiente local).](evidencias/02-L1-depois-cadastro-voluntario.png)

### L4: disciplinas de interesse na busca (RF-07)

- **Problema:** a busca de horários listava todas as disciplinas juntas, sem destacar as que o aluno marcou no cadastro.
- **Correção:** sem filtro, a busca mostra primeiro a seção "Nas suas disciplinas de interesse" e depois "Outras disciplinas". Se não houver horário nas disciplinas de interesse, a tela avisa.
- **Testes automatizados:** três testes "RF-07 (L4)", que cobrem a ordem das seções, o aviso sem horários de interesse e a busca filtrada sem seções.
- **Commit:** `db93619`.

![Figura 3: antes. Aluno interessado em Português vê os horários misturados, com Matemática primeiro.](evidencias/03-L4-antes-busca-aluno.png)

![Figura 4: depois. O horário de Português aparece primeiro, na seção de interesse (ambiente local).](evidencias/04-L4-depois-busca-aluno.png)

### L6, L7, L8, L11 e L12: página inicial (RF-01)

- **Problema:** a página inicial não deixava claro que as aulas são online, citava as matérias só como exemplo e não explicava como os alunos menores de idade são protegidos nem o que se avalia na aprovação dos voluntários.
- **Correção:**
  - destaque "Reforço escolar 100% online e gratuito" na capa (L6);
  - seção "Disciplinas oferecidas" com a lista real do banco (L11);
  - seção "Segurança e privacidade", que explica a aprovação dos voluntários e o que a equipe avalia, o consentimento do responsável (LGPD, art. 14), as sessões só online com link restrito aos participantes e a coleta mínima de dados (L7 e L8);
  - link "Segurança e privacidade" no rodapé de todas as páginas (L12).
- **Testes automatizados:** "RF-01 (L6, L11)" e "RF-01 (L7, L8, L12)".
- **Commit:** `9d208c4`.

![Figura 5: antes. Página inicial sem destaque para o formato online, sem lista de disciplinas e sem seção de segurança.](evidencias/05-inicio-antes.png)

![Figura 6: depois. Página inicial no site publicado, com o destaque, as disciplinas, a seção de segurança e o link no rodapé.](evidencias/06-inicio-depois-site-publicado.png)

![Figura 7: depois, no celular. A página cabe na tela sem rolagem lateral (site publicado).](evidencias/07-inicio-depois-celular-site-publicado.png)

## 5. Pontos não corrigidos e justificativa

- **L2, ver as aulas dadas e os horários disponíveis:** a função já existe. "Minhas sessões" mostra as próximas sessões e o histórico, e "Meus horários" lista os horários publicados. A testadora não chegou a essas telas porque o cadastro dela ainda estava pendente.
- **L3, e-mail sem @:** não foi reproduzido. O servidor recusa e-mails sem @ nos cadastros (por exemplo, "abc", "abc@" e "abc.com"), e o login usa o campo de e-mail do navegador. Falta o testador informar o valor digitado e em qual tela, para confirmar se há falha. O sistema aceita qualquer domínio com formato válido, como `nome@qualquercoisa.com`, porque não confirma o e-mail. Essa é uma limitação conhecida.
- **L5, aviso de nova aula:** notificações por e-mail ou WhatsApp estão fora do escopo da spec. Fica como sugestão para uma próxima versão. Hoje, quando não há horário nas disciplinas de interesse, a busca avisa o aluno (correção L4).
- **L9, documentos do voluntário:** pedir documentos e antecedentes criminais exigiria guardar e conferir dados sensíveis, o que contraria a regra de coleta mínima de dados do projeto. A segurança se apoia na aprovação manual, no consentimento do responsável e nas sessões só online com link restrito. A seção "Segurança e privacidade" explica essa escolha.
- **L10, "Esqueci minha senha":** a recuperação automática de senha está fora do escopo. Por isso a senha é digitada duas vezes no cadastro.
- **L13, contadores zerados:** os indicadores mostram dados reais da campanha. Escondê-los iria contra o objetivo de medir o impacto e contra a regra de honestidade dos dados.
- **L12 (parte), contato, perguntas frequentes e termos de uso:** dependem de um canal de contato oficial da campanha. Ficam como sugestão futura.
- **L14 e L15, depoimentos e programação:** sugestões para versões futuras. Depoimentos dependem de sessões realizadas e de autorização dos usuários. Programação foge do foco atual no reforço das disciplinas escolares.

## 6. Verificação do indicador "Alunos atendidos"

- **Regra (RF-10):** conta o aluno com pelo menos uma sessão marcada como realizada pelo voluntário. Reserva, falta e cancelamento não contam.
- **Teste automatizado:** "RF-10: aluno com várias sessões realizadas conta uma vez; falta, cancelada e agendada não contam". O teste passa.
- **Site publicado (07/12/2026):** 8 voluntários aprovados, 0 alunos atendidos e 0 sessões realizadas. Os números são coerentes, porque nenhuma sessão foi registrada como realizada até essa data.

## 7. Testes automatizados

Suíte executada em 07/12/2026, depois de todas as correções, com `npm test`:

| Testes | Passaram | Falharam |
| --- | --- | --- |
| 115 | 115 | 0 |

Antes das correções, a suíte tinha 109 testes. Foram criados 6 testes novos para as correções, e 2 testes de login foram ajustados ao novo fluxo do cadastro de voluntário.

## 8. Conclusão

Os testes com colegas não encontraram erros de funcionamento: cadastro, login, busca e telas internas funcionaram para todos que testaram. Os pontos relatados foram de clareza e de confiança, principalmente sobre a proteção de menores. Sete pontos foram corrigidos (L1, L4, L6, L7, L8, L11 e L12), cada um com teste automatizado e conferido na aplicação publicada. Os demais foram explicados, registrados como limitação aceita ou deixados como sugestão para versões futuras.
