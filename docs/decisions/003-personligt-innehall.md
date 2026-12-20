# 003 – Personligt innehåll hålls utanför repot

Repot är offentligt. Fotografierna av anteckningsboken checkas aldrig in. Transkriptionen ligger i `src/content/notes.private.ts`, som står i `.gitignore`. Appen laddar den bara om filen finns (`import.meta.glob`), så den publicerade versionen visar ett meddelande i stället.

Transkriptionen läggs till i repot först när användaren uttryckligen har godkänt det.
