# Modelagem UML

Diagramas do Conecta Saber feitos no draw.io. O arquivo `.drawio` é a fonte e abre no aplicativo draw.io ou em [app.diagrams.net](https://app.diagrams.net); o `.png` é a exportação para leitura. Ao editar um diagrama, exporte o PNG de novo.

| Diagrama | Fonte | Imagem | Confere com |
| --- | --- | --- | --- |
| Casos de uso | [casos-de-uso.drawio](casos-de-uso.drawio) | [casos-de-uso.png](casos-de-uso.png) | RF-01 a RF-11 em `specs/001-plataforma-mvp/spec.md` e as rotas de `src/routes/index.js` |
| Classes de domínio | [classes.drawio](classes.drawio) | [classes.png](classes.png) | Modelos em `src/models/index.js` e restrições das migrations em `src/migrations/` |
| Sequência da reserva | [sequencia-reserva.drawio](sequencia-reserva.drawio) | [sequencia-reserva.png](sequencia-reserva.png) | `alunoController.reservar` e `reservaService.reservar` (RF-07) |
| Atividades | [atividades.drawio](atividades.drawio) | [atividades.png](atividades.png) | Ciclo de RF-03, RF-05 a RF-10, nos services `voluntarioService`, `horarioService`, `reservaService` e `sessaoService` |

## Casos de uso

![Diagrama de casos de uso](casos-de-uso.png)

- O visitante, sem login, vê a campanha e os indicadores e faz os cadastros.
- Aluno, voluntário e administrador são especializações de "Usuário cadastrado", que entra e sai do sistema (RF-04). Cada perfil só acessa as próprias rotas (`exigirPerfil`).
- Cancelar (RF-08) e registrar realização ou falta (RF-09) estendem "Ver minhas sessões", porque são feitos nessa tela.

## Classes de domínio

![Diagrama de classes](classes.png)

- Cada classe corresponde a um modelo Sequelize e a uma tabela. `Aluno` e `Voluntario` usam o `id` do `Usuario` como chave (`usuarioId`).
- As associações muitos-para-muitos com `Disciplina` viram as tabelas `aluno_disciplinas` e `voluntario_disciplinas`.
- `Campanha` tem uma única linha, garantida por `CHECK (id = 1)`.
- As regras de negócio ficam nos services, por isso as classes não têm operações. Restrições garantidas pelo banco aparecem como notas: uma sessão não cancelada por horário (índice único parcial) e horários sem sobreposição (restrição `EXCLUDE`).

## Sequência da reserva

![Diagrama de sequência da reserva](sequencia-reserva.png)

- A linha do horário é travada com `SELECT ... FOR UPDATE` dentro da transação. De duas reservas simultâneas, a segunda espera e encontra o horário já reservado.
- O índice único parcial é a última garantia: se recusar o `INSERT`, o service também devolve "indisponivel".
- Depois do POST, o controller sempre redireciona (padrão POST/redirect/GET), com mensagem de sucesso ou de erro.

## Atividades

![Diagrama de atividades](atividades.png)

Mostra o ciclo de uma sessão: cadastro e aprovação do voluntário, publicação do horário, busca e reserva pelo aluno, cancelamento ou realização, e registro pelo voluntário. Só sessões realizadas entram nos indicadores (RF-10); faltas ficam apenas no histórico.
