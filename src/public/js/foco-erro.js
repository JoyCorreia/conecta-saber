// Depois de um envio com erro, leva o foco ao primeiro campo destacado,
// para o leitor de tela anunciar o campo e a mensagem de erro.
const campoComErro = document.querySelector('main .is-invalid');
if (campoComErro) campoComErro.focus();
