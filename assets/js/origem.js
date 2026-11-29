// Origem do contato na página /links.
// O HTML já vem com "(vim pelo Instagram)". Com ?de=linkedin no endereço,
// as mensagens do WhatsApp passam a terminar em "(vim pelo LinkedIn)".
// Só aceita valores da lista; qualquer outro cai no padrão.

const ORIGENS = { instagram: 'Instagram', linkedin: 'LinkedIn' };
const PADRAO = 'Instagram';

export function origemDe(search) {
  const valor = new URLSearchParams(search).get('de');
  return ORIGENS[(valor || '').toLowerCase()] || PADRAO;
}

export function trocarOrigem(href, origem) {
  if (origem === PADRAO || !href.startsWith('https://wa.me/')) return href;
  const [base, texto] = href.split('?text=');
  if (!texto) return href;
  const novo = decodeURIComponent(texto).replace(/\(vim pelo [^)]+\)$/, `(vim pelo ${origem})`);
  return `${base}?text=${encodeURIComponent(novo)}`;
}

if (typeof document !== 'undefined') {
  const origem = origemDe(window.location.search);
  if (origem !== PADRAO) {
    for (const a of document.querySelectorAll('a[href^="https://wa.me/"]')) {
      a.href = trocarOrigem(a.getAttribute('href'), origem);
    }
  }
}
