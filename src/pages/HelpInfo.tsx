// Vad som hjälper dig i appen, vad som är regler och vad som är en riktig kompilator, och varför
// ingen AI-modell är inbyggd. Siffrorna är uppmätta, se docs/decisions/005-lokal-ai.md.
import { useEffect, useState } from 'react';
import { href } from '../lib/router';

const ENGINES: { what: string; how: string; net: boolean }[] = [
  { what: 'Svara på programmets frågor', how: 'Samma kompilator. En liten extra fil får programmet att vänta på nästa svar. Klocka och slump står still under en omgång', net: true },
  { what: 'Köra och testa kod', how: 'Riktig kompilator (GCC) hos Compiler Explorer eller Wandbox', net: true },
  { what: 'Förklara kompileringsfel, rättningsförslag', how: 'Kompilatorns meddelande plus regler över syntaxträdet', net: false },
  { what: 'Förklara kod, granska, annat sätt, symboler', how: 'Regler över syntaxträdet', net: false },
  { what: 'Bygg med Claude', how: 'Riktig AI, i din egen Claude-app. Appen gör texten, du skickar den och klistrar in svaret', net: true },
  { what: 'Bygg direkt här', how: 'Regler: textspel, quiz, menyer, miniräknare och 12 mallar', net: false },
  { what: 'Bedöma svar med egna ord', how: 'Nyckelidéer och vanliga missförstånd, ingen språkförståelse', net: false },
  { what: 'Unreal-kod', how: 'Lista över makron och vanliga misstag. Kompileras aldrig här', net: false },
  { what: 'Text till Claude Code', how: 'Byggs av ditt projekt. Du kopierar den själv', net: false },
];

const MODELS = [
  { name: 'Qwen3 0.6B', size: '0,4 GB', verdict: 'Obegriplig svenska, fel fakta' },
  { name: 'Qwen3.5 0.8B', size: '0,5 GB', verdict: 'Fel fakta' },
  { name: 'Gemma 3 1B', size: '0,8 GB', verdict: 'Gav Python i stället för C++, fel om char och semikolon' },
  { name: 'Qwen3 1.7B', size: '1,1 GB', verdict: 'Ibland rätt, men fel om oändliga loopar och logiska fel' },
  { name: 'Qwen3.5 2B', size: '1,3 GB', verdict: 'Påhittade ord, fel om break och semikolon' },
  { name: 'Gemma 3 4B', size: '2,5 GB', verdict: 'Mest rätt, för stor för en telefon' },
  { name: 'Gemma 4 E2B', size: '3,1 GB', verdict: 'Rätt på de två frågor som hann testas, för stor för en telefon' },
];

interface Device {
  gpu: boolean;
  memory: number | null;
  free: number | null;
}

export function HelpInfoPage() {
  const [d, setD] = useState<Device | null>(null);
  useEffect(() => {
    const nav = navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> }; deviceMemory?: number };
    void Promise.all([nav.gpu?.requestAdapter().catch(() => null) ?? null, navigator.storage?.estimate?.().catch(() => null) ?? null]).then(([a, e]) => setD({ gpu: Boolean(a), memory: nav.deviceMemory ?? null, free: e?.quota ? (e.quota - (e.usage ?? 0)) / 1e9 : null }));
  }, []);
  return (
    <div>
      <h1>Hjälpen och AI</h1>
      <p>Appen innehåller ingen AI-modell, men kan öppna din egen Claude. Hjälpen i appen byggs av en riktig kompilator, din kod och fasta regler. Därför kan den säga nej ibland, men den hittar inte på.</p>
      <div className="card">
        <h2>Vad gör vad?</h2>
        <div className="table-wrap md">
          <table>
            <thead>
              <tr>
                <th>Funktion</th>
                <th>Så fungerar den</th>
                <th>Internet</th>
              </tr>
            </thead>
            <tbody>
              {ENGINES.map((e) => (
                <tr key={e.what}>
                  <td>{e.what}</td>
                  <td>{e.how}</td>
                  <td>{e.net ? 'Behövs' : 'Behövs inte'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small">
          När du kör skickas koden till kompilatortjänsten. Skriv därför inga lösenord eller privata uppgifter i den. Tjänsten väljs i <a href={href('/installningar')}>Inställningar</a>.
        </p>
      </div>
      <div className="card">
        <h2>Varför ingen lokal AI?</h2>
        <p>Sju öppna modeller testades med frågor om C++ på svenska. De som får plats på en telefon gav fel förklaringar så ofta att de skulle lära ut fel saker.</p>
        <div className="table-wrap md">
          <table>
            <thead>
              <tr>
                <th>Modell</th>
                <th>Nedladdning</th>
                <th>Resultat</th>
              </tr>
            </thead>
            <tbody>
              {MODELS.map((m) => (
                <tr key={m.name}>
                  <td>{m.name}</td>
                  <td>{m.size}</td>
                  <td>{m.verdict}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small">Qwen3 1.7B kördes också i en webbläsare på en dator, utan grafikkort: 29 sekunder för tre meningar. Ingen av modellerna är testad på en riktig iPhone.</p>
      </div>
      <div className="card">
        <h2>Den här enheten</h2>
        {d ? (
          <ul className="notes-list compact">
            <li>WebGPU: {d.gpu ? 'finns' : 'finns inte'}</li>
            <li>Minne: {d.memory ? `minst ${d.memory} GB enligt webbläsaren` : 'webbläsaren berättar inte'}</li>
            <li>Plats för sidan: {d.free !== null ? `ungefär ${d.free.toFixed(1)} GB` : 'webbläsaren berättar inte'}</li>
          </ul>
        ) : (
          <p className="muted">Kontrollerar…</p>
        )}
      </div>
      <div className="card">
        <h2>När du vill ha riktig AI</h2>
        <p>
          Gå till <a href={href('/skapa')}>Bygg något</a> och tryck på Bygg med Claude. För ett projekt du redan har: öppna det i <a href={href('/kod')}>Studio</a> och välj Claude Code. Du får en färdig text med kod, fel och testresultat att klistra in där du redan har Claude.
        </p>
      </div>
    </div>
  );
}
