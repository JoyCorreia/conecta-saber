# Spec 001: Plataforma Conecta Saber

**Status:** aprovada em 2026-11-01; revisada em 2026-12-07 com as correções dos testes com colegas (L1, L4, L6, L7, L8, L11 e L12, em RF-01, RF-03 e RF-07)
**Origem:** proposta da etapa 1 (PIT I)

## Problema

Alunos de escolas públicas acumulam dificuldades em disciplinas básicas, como Matemática e Português, sem acesso a reforço escolar. Quem quer ajudar não tem um caminho simples para encontrar quem precisa de apoio.

## Objetivo

Transformar a sensibilização da campanha em ação: quem chega à plataforma consegue oferecer ou buscar reforço gratuito, e a campanha consegue medir seu impacto.

## Perfis

| Perfil | Descrição |
| --- | --- |
| Visitante | Sem login. Conhece a campanha e os indicadores. |
| Aluno | Estudante ou responsável que busca reforço. Agenda sessões. |
| Voluntário | Oferece horários de reforço, após aprovação. |
| Administrador | Aprova voluntários e acompanha a campanha. |

## Requisitos funcionais

### Campanha

**RF-01: Página da campanha.** O visitante vê a apresentação da campanha, o ODS 4, como participar e os indicadores gerais.
- A página abre sem login.
- Há chamadas para os cadastros de aluno e de voluntário.
- Os indicadores exibidos são os mesmos do RF-10.
- Destaca, logo no início, que as sessões são 100% online e gratuitas. (Correção L6, testes com colegas.)
- Lista as disciplinas oferecidas, lidas do banco, e informa que cada voluntário escolhe as que ensina. (Correção L11.)
- Tem a seção "Segurança e privacidade", que explica como os alunos são protegidos: o que a equipe avalia antes de aprovar um voluntário, o consentimento do responsável, as sessões só online com link restrito aos participantes, a coleta mínima de dados e por que documentos não são pedidos. O rodapé de todas as páginas tem um link para essa seção. (Correções L7, L8 e L12.)

### Cadastro e acesso

**RF-02: Cadastro de aluno.** Coleta nome, e-mail, senha, data de nascimento, série e disciplinas de interesse.
- E-mail repetido é recusado com mensagem clara.
- Se a data de nascimento indicar menor de 18 anos, nome e e-mail do responsável e o aceite de consentimento são obrigatórios.
- Para maiores de 18 anos, os dados do responsável não são guardados.
- A senha tem de 8 a 72 caracteres e é digitada duas vezes, já que não há recuperação automática de senha.
- A série é escolhida em uma lista: 1º ao 9º ano do Ensino Fundamental, 1ª à 3ª série do Ensino Médio ou EJA.

**RF-03: Cadastro de voluntário.** Coleta nome, e-mail, senha, disciplinas que ensina e uma breve apresentação.
- O voluntário começa com status "pendente" e só publica horários depois de aprovado.
- Ao concluir o cadastro, o voluntário vê uma página que informa que o cadastro aguarda a aprovação do administrador e explica os próximos passos. Enquanto estiver pendente, "Meus horários" repete esse aviso. (Correção L1, testes com colegas.)
- E-mail já cadastrado, por qualquer perfil, é recusado.
- A senha segue as mesmas regras do RF-02, e a apresentação tem de 30 a 1.000 caracteres.

**RF-04: Login e logout.** Usuários entram com e-mail e senha.
- Credenciais inválidas geram uma mensagem que não revela qual campo está errado.
- Cada perfil só acessa as próprias áreas.
- Depois de 10 tentativas que falham em 15 minutos, vindas do mesmo endereço, o login fica bloqueado até o fim desse prazo.
- Após o login, cada perfil vai para sua área: aluno para a busca de horários, voluntário para os próprios horários e administrador para os voluntários pendentes.

**RF-05: Aprovação de voluntários.** O administrador lista voluntários pendentes e os aprova ou recusa.
- A recusa impede o voluntário de publicar horários.
- Só cadastros pendentes são avaliados; a decisão fica registrada com data e não é alterada pela tela.

### Sessões de reforço

**RF-06: Publicação de horários.** O voluntário aprovado publica horários com disciplina, data, hora, duração e link da sala online.
- Não aceita data passada nem sobreposição com outro horário do mesmo voluntário.
- O voluntário pode remover um horário que ainda não foi reservado.
- A disciplina do horário é uma das que o voluntário ensina, e a duração é escolhida em uma lista: 30, 45, 60, 90 ou 120 minutos.
- O link da sala começa com `https://`.
- O voluntário vê e remove apenas os próprios horários.

**RF-07: Agendamento.** O aluno busca horários livres por disciplina e reserva um deles.
- Cada horário aceita um aluno; duas reservas simultâneas não podem ser confirmadas para o mesmo horário.
- O link da sala só aparece para o aluno e o voluntário da sessão, em "Minhas sessões", enquanto ela está agendada e não terminou.
- Em "Minhas sessões", cada usuário vê apenas as próprias sessões, separadas em próximas e histórico; sessão agendada cujo horário já terminou aparece como "aguardando registro".
- A busca mostra disciplina, data, horário e nome do voluntário; sem disciplina escolhida, lista os horários livres de todas.
- Sem disciplina escolhida, os horários das disciplinas de interesse do aluno aparecem primeiro, em uma seção própria, e os demais vêm depois. Se não houver horário livre nas disciplinas de interesse, a tela avisa. (Correção L4, testes com colegas.)

**RF-08: Cancelamento.** Aluno ou voluntário cancela uma sessão futura.
- Se o aluno cancelar, o horário volta a ficar livre.
- Se o voluntário cancelar, o horário deixa de ser oferecido.
- Só é cancelada sessão agendada que ainda não começou, e somente por um dos seus participantes; a tela pede confirmação antes.

**RF-09: Registro de realização.** Depois do horário, o voluntário marca a sessão como realizada ou como falta do aluno.
- Só sessões realizadas contam nos indicadores.
- O registro é feito só pelo voluntário da sessão, depois do fim do horário, uma única vez; sessões canceladas não são registradas.

### Indicadores

**RF-10: Painel de indicadores.** Mostra voluntários aprovados, alunos atendidos, sessões realizadas e alcance nas redes sociais, cada um comparado à sua meta.
- Aluno atendido é o aluno com pelo menos uma sessão realizada.
- O painel público exibe apenas números agregados.
- Metas iniciais: 15 voluntários, 40 alunos, 60 sessões e alcance de 1.000 pessoas.

**RF-11: Alcance e metas.** O administrador atualiza manualmente o alcance nas redes sociais e edita as metas.
- Só o administrador acessa a tela.
- Alcance e metas são números inteiros de 0 a 1.000.000.000; valor negativo, decimal ou vazio é recusado com mensagem no campo, e nada é alterado.
- Ao salvar, a data da atualização é registrada e o painel do RF-10 passa a mostrar os novos valores.

## Requisitos não funcionais

- **RNF-01:** interface responsiva, utilizável em celular.
- **RNF-02:** interface em português do Brasil.
- **RNF-03:** datas e horários exibidos no fuso de Brasília.
- **RNF-04:** aplicação publicada em HTTPS, acessível pelos testadores.

## Fora do escopo

- Videochamada própria: a sessão usa um link externo, como Google Meet.
- Pagamentos, chat e notificações por e-mail ou WhatsApp.
- Integração com APIs de redes sociais.
- Recuperação automática de senha.

## Decisões

1. **Sessões somente online.** A proposta não define o formato; online dispensa endereço e reduz a exposição de menores.
2. **Aprovação manual de voluntários.** Não estava explícita na proposta, mas foi incluída porque há contato com menores.
3. **O cadastro de menor pode ser feito pelo próprio aluno,** com os dados e o aceite do responsável informados no formulário, sem confirmação por e-mail. O consentimento fica declarado, não comprovado; essa limitação é aceita no contexto acadêmico.
