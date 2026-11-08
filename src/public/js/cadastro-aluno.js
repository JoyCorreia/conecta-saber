// Esconde os dados do responsável quando a data indica 18 anos ou mais.
// É só conveniência: a regra é validada no servidor (RF-02).
const nascimento = document.getElementById('dataNascimento');
const responsavel = document.getElementById('responsavel');

function maiorDeIdade(valor) {
  if (!valor) return false;
  const [ano, mes, dia] = valor.split('-').map(Number);
  const hoje = new Date();
  const aniversario = new Date(hoje.getFullYear(), mes - 1, dia);
  const idade = hoje.getFullYear() - ano - (hoje < aniversario ? 1 : 0);
  return idade >= 18;
}

function atualizar() {
  responsavel.hidden = maiorDeIdade(nascimento.value);
}

nascimento.addEventListener('change', atualizar);
atualizar();
