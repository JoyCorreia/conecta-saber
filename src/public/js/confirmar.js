// Pede confirmação antes de enviar formulários de ações difíceis de desfazer,
// como cancelar uma sessão. O texto vem do atributo data-confirmar.
document.querySelectorAll('form[data-confirmar]').forEach((formulario) => {
  formulario.addEventListener('submit', (evento) => {
    if (!window.confirm(formulario.dataset.confirmar)) evento.preventDefault();
  });
});
