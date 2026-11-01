// A política de segurança bloqueia estilos inline no HTML, então a largura é aplicada aqui.
document.querySelectorAll('[data-percentual]').forEach((barra) => {
  barra.style.width = `${barra.dataset.percentual}%`;
});
