// Interaktiv 2D-bild för spelmatematiken: två punkter (spelare och fiende) som kan flyttas
// genom att trycka eller dra. Visar koordinater, avstånd, riktning, vinkel eller lerp.
import { useRef, useState } from 'react';

type Mode = 'points' | 'lerp' | 'angle';
interface P {
  x: number;
  y: number;
}

const R = 10; // rutnätet går från -10 till 10
const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',').replace(/^-0$/, '0');

export function VectorPlayground({ mode }: { mode: Mode }) {
  const [player, setPlayer] = useState<P>({ x: -4, y: -2 });
  const [enemy, setEnemy] = useState<P>({ x: 2, y: 6 });
  const [active, setActive] = useState<'player' | 'enemy'>('enemy');
  const [t, setT] = useState(0.5);
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  function place(clientX: number, clientY: number) {
    const rect = svg.current!.getBoundingClientRect();
    const x = Math.round(((clientX - rect.left) / rect.width) * 2 * R - R);
    const y = Math.round(R - ((clientY - rect.top) / rect.height) * 2 * R);
    const p = { x: Math.max(-R, Math.min(R, x)), y: Math.max(-R, Math.min(R, y)) };
    if (active === 'player') setPlayer(p);
    else setEnemy(p);
  }

  const dx = enemy.x - player.x;
  const dy = enemy.y - player.y;
  const dist2 = dx * dx + dy * dy;
  const dist = Math.sqrt(dist2);
  const nx = dist ? dx / dist : 0;
  const ny = dist ? dy / dist : 0;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const lerp = { x: player.x + dx * t, y: player.y + dy * t };
  // SVG har y nedåt, så y vänds vid ritning.
  const sx = (x: number) => x;
  const sy = (y: number) => -y;

  const grid = [];
  for (let i = -R; i <= R; i++) {
    grid.push(<line key={`v${i}`} x1={i} y1={-R} x2={i} y2={R} stroke="var(--line-soft)" strokeWidth={i === 0 ? 0.12 : 0.04} />);
    grid.push(<line key={`h${i}`} x1={-R} y1={i} x2={R} y2={i} stroke="var(--line-soft)" strokeWidth={i === 0 ? 0.12 : 0.04} />);
  }

  return (
    <div className="card playground">
      <span className="lbl-head">Prova själv</span>
      <div className="row" role="group" aria-label="Vilken punkt flyttas">
        <button className={active === 'player' ? 'chip on' : 'chip'} aria-pressed={active === 'player'} onClick={() => setActive('player')}>
          Flytta spelaren (S)
        </button>
        <button className={active === 'enemy' ? 'chip on' : 'chip'} aria-pressed={active === 'enemy'} onClick={() => setActive('enemy')}>
          Flytta fienden (F)
        </button>
      </div>
      <svg
        ref={svg}
        viewBox={`${-R - 0.5} ${-R - 0.5} ${2 * R + 1} ${2 * R + 1}`}
        className="playground-svg"
        role="img"
        aria-label={`Spelaren på (${player.x}, ${player.y}), fienden på (${enemy.x}, ${enemy.y})`}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          place(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => dragging.current && place(e.clientX, e.clientY)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        {grid}
        <line x1={sx(player.x)} y1={sy(player.y)} x2={sx(enemy.x)} y2={sy(enemy.y)} stroke="var(--ink-3)" strokeWidth={0.12} strokeDasharray="0.4 0.3" />
        {mode === 'angle' && <line x1={sx(player.x)} y1={sy(player.y)} x2={sx(player.x + 3)} y2={sy(player.y)} stroke="var(--ink-3)" strokeWidth={0.1} />}
        {mode === 'points' && dist > 0 && (
          <line x1={sx(player.x)} y1={sy(player.y)} x2={sx(player.x + nx * 2)} y2={sy(player.y + ny * 2)} stroke="var(--ink-2)" strokeWidth={0.25} />
        )}
        {mode === 'lerp' && <circle cx={sx(lerp.x)} cy={sy(lerp.y)} r={0.45} fill="var(--good)" />}
        <circle cx={sx(player.x)} cy={sy(player.y)} r={0.55} fill="var(--accent)" />
        <text x={sx(player.x) + 0.7} y={sy(player.y) - 0.6} fontSize={1} fill="var(--ink)">
          S
        </text>
        <circle cx={sx(enemy.x)} cy={sy(enemy.y)} r={0.55} fill="var(--warn)" />
        <text x={sx(enemy.x) + 0.7} y={sy(enemy.y) - 0.6} fontSize={1} fill="var(--ink)">
          F
        </text>
      </svg>
      <p className="fine">Tryck eller dra i rutnätet. Rutnätet går från −10 till 10, och y är uppåt.</p>
      <table className="playground-values small">
        <tbody>
          <tr>
            <td>Spelaren S</td>
            <td>
              ({player.x}, {player.y})
            </td>
          </tr>
          <tr>
            <td>Fienden F</td>
            <td>
              ({enemy.x}, {enemy.y})
            </td>
          </tr>
          <tr>
            <td>Riktning F − S</td>
            <td>
              ({dx}, {dy})
            </td>
          </tr>
          {mode !== 'lerp' && (
            <>
              <tr>
                <td>Avstånd i kvadrat</td>
                <td>
                  {dx}² + {dy}² = {dist2}
                </td>
              </tr>
              <tr>
                <td>Avstånd</td>
                <td>√{dist2} ≈ {fmt(dist)}</td>
              </tr>
            </>
          )}
          {mode === 'points' && (
            <tr>
              <td>Normaliserad riktning (kort pil)</td>
              <td>{dist ? `(${fmt(nx)}, ${fmt(ny)})` : 'finns inte – punkterna är samma'}</td>
            </tr>
          )}
          {mode === 'angle' && (
            <>
              <tr>
                <td>Vinkel atan2(dy, dx)</td>
                <td>
                  {fmt(angle)}° = {fmt((angle * Math.PI) / 180)} radianer
                </td>
              </tr>
              <tr>
                <td>(cos, sin) av vinkeln</td>
                <td>{dist ? `(${fmt(nx)}, ${fmt(ny)})` : '–'}</td>
              </tr>
            </>
          )}
        </tbody>
      </table>
      {mode === 'lerp' && (
        <label className="field">
          <span>
            t = {fmt(t)} → lerp(S, F, t) = ({fmt(lerp.x)}, {fmt(lerp.y)})
          </span>
          <input type="range" min={0} max={1} step={0.05} value={t} onChange={(e) => setT(Number(e.target.value))} style={{ width: '100%' }} aria-label="t" />
        </label>
      )}
    </div>
  );
}
