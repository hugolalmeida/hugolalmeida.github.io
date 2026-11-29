// Interações leves. Sem este arquivo a página funciona igual: tudo já é visível
// e o menu do celular é um <details> nativo.
(() => {
  const header = document.querySelector('.site-header');
  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 16);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Fecha o menu do celular ao escolher um destino.
  const menu = document.querySelector('.nav-mobile');
  menu?.addEventListener('click', (e) => {
    if (e.target.closest('a')) menu.removeAttribute('open');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu?.open) {
      menu.removeAttribute('open');
      menu.querySelector('summary')?.focus();
    }
  });

  // Um único momento de movimento: os preços sobem quando a faixa lavanda entra na tela.
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const band = document.querySelector('.paid-band');
  if (!band || reduce.matches || !('IntersectionObserver' in window)) return;
  band.classList.add('will-reveal');
  const io = new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) {
      band.classList.add('is-revealed');
      io.disconnect();
    }
  }, { threshold: 0.35 });
  io.observe(band);
})();
