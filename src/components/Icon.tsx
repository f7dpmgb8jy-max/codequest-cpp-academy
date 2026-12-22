// Appens egna ikoner: enkla linjer i ett rutnät om 24, i samma stil som resten av gränssnittet.
const PATHS = {
  hem: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  kurs: 'M4 5h6l2 2 2-2h6v13h-6l-2 2-2-2H4zM12 7v13',
  studio: 'M8 6 3 12l5 6M16 6l5 6-5 6M13.5 5l-3 14',
  traning: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
  mer: 'M4 7h16M4 12h16M4 17h16',
  felsok: 'M8 10h8v5a4 4 0 0 1-8 0zM9 10V8a3 3 0 0 1 6 0v2M4 8l4 3M20 8l-4 3M3 14h5M21 14h-5M5 20l3.5-3M19 20l-3.5-3',
  bygg: 'M4 20 14 10M12 8l4-4 4 4-4 4zM5 5v4M3 7h4M18 16v4M16 18h4',
  forklara: 'M4 5h16v11h-9l-5 4v-4H4zM8 9h8M8 12h5',
  misstag: 'M5 12a7 7 0 1 0 2-5L4 10M4 5v5h5M12 9v4l3 2',
  matte: 'M18 5H6l7 7-7 7h12',
  granska: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21',
  visualisera: 'M4 5h16v14H4zM10 9v6l5-3z',
  profil: 'M12 3l8 5v8l-8 5-8-5V8zM12 8l4 2.5v4L12 17l-4-2.500v-4z',
  projekt: 'M6 21V4h12l-3 4 3 4H6',
  anteckningar: 'M5 20h14M6 16l1-4 9-9 3 3-9 9z',
  referens: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h3',
  hjalp: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 7.500v.5',
  installningar: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  snabb: 'M13 3 5 14h6l-1 7 8-11h-6z',
  repetera: 'M4 11a7 7 0 0 1 13-3l2 2M20 5v5h-5M20 13a7 7 0 0 1-13 3l-2-2M4 19v-5h5',
  prov: 'M4 12l5 5L20 6',
  fraga: 'M8 9a4 4 0 1 1 5.500 3.700c-1 .5-1.500 1.200-1.500 2.300M12 19v.5',
  pil: 'M9 5l7 7-7 7',
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" strokeLinejoin="miter" aria-hidden focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
