# NBL Scoreboard

Placar de transmissão da NBL (6 quartos x 2 min, sem relógio de posse).

## Como usar
- Abra `index.html` no navegador (funciona offline). Para instalar no Android, hospede a pasta em HTTPS
  (GitHub Pages, Netlify, Cloudflare Pages) e use "Instalar app" / "Adicionar à tela inicial" no Chrome.
- `nbl-placar-standalone.html` é a mesma coisa em UM arquivo só (logos embutidas): basta enviar para o celular e abrir.

## Estrutura
- `teams.js`  → cadastro das 16 franquias (nome, cores, arquivo do escudo). Edite aqui para mudar nomes/cores.
- `logos/`    → escudos recortados das montagens originais + `nbl_badge.png` (logo da liga).
- `style.css` → visual da transmissão. `app.js` → cronômetro, pontuação, seleção, tela cheia, salvamento.
- `manifest.json` + `sw.js` → instalação como app (PWA) e uso offline.

## Gerar APK de verdade (precisa de internet, feito uma vez)
1. Hospede a pasta em HTTPS.
2. Abra https://www.pwabuilder.com, cole a URL e escolha "Android" → baixe o pacote e gere o APK/AAB.
   (Alternativa: `npx @bubblewrap/cli init --manifest=https://SEU-SITE/manifest.json` e `bubblewrap build`.)
3. Alternativa com Capacitor: `npm i @capacitor/core @capacitor/cli @capacitor/android`, `npx cap init`,
   copie esta pasta para `www/`, `npx cap add android`, `npx cap open android` e gere o APK no Android Studio.

## Atalhos (computador)
Espaço = iniciar/pausar · F = tela cheia · Z = desfazer ponto
