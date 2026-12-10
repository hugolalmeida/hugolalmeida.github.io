# Pasta gerada

Este diretório é o site público do Kit Básico, em HTML estático. Não edite estes arquivos à mão: o próximo build substitui a pasta, e este texto precisa ser recolocado depois.

Fonte: repositório Origin [`hugo-tech/kit-agente-whatsapp`](https://origin.cursor.com/hugo-tech/kit-agente-whatsapp). Esta cópia saiu do commit `324f9ba8b5f80a046eba22307ac5d25c4392f5eb`, na branch `cursor/preco-kit-basico-7d32`.

O preço do cartão depende de `hotmartUrl` em `src/config/site.ts`. Enquanto estiver vazio, o botão fica “Em breve”. Com uma URL `https`, o mesmo botão vira “Comprar”.

O site pessoal continua na raiz. O GitHub Pages deste repositório é publicado por Actions (`.github/workflows/pages.yml`), que copia `kit/` para o artefato. Sem a linha `cp -r kit _site/`, a pasta fica no Git e não vai para o ar.

## Como regenerar

No clone do repositório de origem, com Node 20 ou mais novo:

```bash
npm ci
NEXT_PUBLIC_BASE_PATH=/kit \
NEXT_PUBLIC_SITE_URL=https://hugolalmeida.github.io/kit \
npm run build
```

Apague o conteúdo de `kit/` aqui, copie para dentro dele o conteúdo de `out/` (incluindo `.nojekyll`) e reponha este `LEIA-ME.md`.
