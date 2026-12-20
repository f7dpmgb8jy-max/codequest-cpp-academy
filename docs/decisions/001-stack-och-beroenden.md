# 001 – Stack och beroenden

**Beslut:** React 19 + TypeScript + Vite, publicerat som statisk PWA på GitHub Pages. Ingen server, ingen inloggning, all data i `localStorage`.

| Beroende | Varför |
|---|---|
| react, react-dom | Komponenter och tillstånd för många interaktiva övningstyper. |
| codemirror + @codemirror/* | Riktig kodeditor med C++-färgning, radnummer, autoindrag, autostängda parenteser, autokomplettering och ångra. Fungerar med pekskärm. |
| @lezer/highlight | Samma färgning i statiska kodexempel som i editorn, utan extra bibliotek. |
| vite, @vitejs/plugin-react, typescript | Bygge och typkontroll. |
| vitest, @types/node | Tester som kör alla facit mot riktig g++. |

Inget routerbibliotek (egen hash-router, fungerar på GitHub Pages), inget tillståndsbibliotek (`useSyncExternalStore`), ingen PWA-plugin (en liten handskriven service worker i `public/sw.js`).
