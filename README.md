# hugolalmeida.github.io

Página de serviços de Hugo L. Almeida — sites, sistemas e automações sob medida.
Publicada em `https://hugolalmeida.github.io/`. O portfólio continua em `https://hugolalmeida.github.io/hugo-almeida-portfolio/`.

HTML, CSS e JS estáticos, sem dependências. Node 20 ou mais novo só para testar e visualizar.

## Link da bio do Instagram

Use `https://hugolalmeida.github.io/links/` na bio. Os botões de WhatsApp dessa página mandam a mensagem terminando em "(vim pelo Instagram)"; os da página principal, em "(vim pelo site)". Assim você sabe de onde veio cada contato. No LinkedIn, use `https://hugolalmeida.github.io/links/?de=linkedin`: as mensagens passam a terminar em "(vim pelo LinkedIn)". A página fica em `links/index.html` e o estilo em `assets/css/links.css`.

## Rodar e testar

```sh
npm run dev     # http://localhost:4180/
npm test        # testes de conteúdo, imagens, CSS, JS e publicação
npm run check   # verificações rápidas (preços, termos proibidos, links do WhatsApp, imagens)
```

## Onde mudar cada coisa

- **Textos, preços, FAQ, horários:** `index.html`. Ao mudar um preço, mude também o bloco `application/ld+json` no topo do arquivo e o catálogo do agente no WhatsApp, para os três dizerem a mesma coisa.
- **Cores e fontes:** `assets/css/tokens.css`. Layout: `assets/css/site.css`.
- **Links do WhatsApp:** o texto vai codificado depois de `?text=` e precisa terminar em "(vim pelo site)" — é assim que você sabe quem veio da página. Para gerar um novo:
  `node -e "console.log('https://wa.me/5524999877658?text=' + encodeURIComponent('Sua mensagem. (vim pelo site)'))"`
- **Depoimentos:** a seção `#depoimentos` já existe no `index.html`, oculta. Preencha o texto e o nome e remova o atributo `hidden` da `<section>`. Depois rode `npm test` e ajuste o teste `testimonials-hidden`.
- **Imagens:** ficam prontas em `assets/img/`. Para refazer (por exemplo, nova captura do StructFlow), veja `tools/preparar_imagens.py`. Depois de trocar qualquer imagem, rode `python tests/redacao_test.py` (precisa do Pillow): ele confere nos pixels que o nome do escritório continua ilegível.

## Publicar

1. Crie no GitHub o repositório **`hugolalmeida.github.io`** (público, exatamente com esse nome).
2. Envie este repositório para a branch `main`.
3. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.
4. Acompanhe o workflow **Publicar página no GitHub Pages** na aba **Actions**.

O workflow roda os testes e publica `index.html`, `404.html`, `favicon.svg`, `assets/`, `links/`, `en/` e `kit/`. Documentos de planejamento, ferramentas e notas de design não vão para o ar. A pasta `kit/` é o site do Kit Básico; veja `kit/LEIA-ME.md`.
