import { lazy, Suspense, useEffect } from 'react';
import { href, useRoute } from './lib/router';
import { useApplyTheme } from './lib/theme';
import { getSaveError, update } from './lib/store';
import { ThemeToggle } from './components/ThemeToggle';

import { HomePage } from './pages/Home';

// Sidor laddas när de behövs, så att första laddningen på mobilen blir mindre.
const Daily = () => import('./pages/Daily');
const Learn = () => import('./pages/Learn');
const Missions = () => import('./pages/Missions');
const DailyPage = lazy(() => Daily().then((m) => ({ default: m.DailyPage })));
const LearnPage = lazy(() => Learn().then((m) => ({ default: m.LearnPage })));
const ModulePage = lazy(() => Learn().then((m) => ({ default: m.ModulePage })));
const LessonPage = lazy(() => Learn().then((m) => ({ default: m.LessonPage })));
const ExercisePage = lazy(() => Learn().then((m) => ({ default: m.ExercisePage })));
const PracticePage = lazy(() => import('./pages/Practice').then((m) => ({ default: m.PracticePage })));
const WorkshopPage = lazy(() => import('./pages/Workshop').then((m) => ({ default: m.WorkshopPage })));
const ExamsPage = lazy(() => import('./pages/Exams').then((m) => ({ default: m.ExamsPage })));
const ProjectsPage = lazy(() => import('./pages/Projects').then((m) => ({ default: m.ProjectsPage })));
const NotesPage = lazy(() => import('./pages/Notes').then((m) => ({ default: m.NotesPage })));
const ReferencePage = lazy(() => import('./pages/Reference').then((m) => ({ default: m.ReferencePage })));
const SettingsPage = lazy(() => import('./pages/Settings').then((m) => ({ default: m.SettingsPage })));
const MissionsPage = lazy(() => Missions().then((m) => ({ default: m.MissionsPage })));
const MissionPage = lazy(() => Missions().then((m) => ({ default: m.MissionPage })));
const DiagnosticPage = lazy(() => Missions().then((m) => ({ default: m.DiagnosticPage })));

const NAV: { path: string; label: string; short?: string; ico: string; tab: boolean }[] = [
  { path: '/', label: 'Hem', ico: '⌂', tab: true },
  { path: '/uppdrag', label: 'Uppdrag', ico: '▶', tab: true },
  { path: '/utbildning', label: 'Lektioner', short: 'Lär', ico: '▤', tab: true },
  { path: '/kod', label: 'Kodverkstad', short: 'Kod', ico: '{}', tab: true },
  { path: '/traning', label: 'Träning', ico: '◎', tab: false },
  { path: '/prov', label: 'Prov', ico: '✓', tab: false },
  { path: '/projekt', label: 'Projekt', ico: '⚑', tab: false },
  { path: '/anteckningar', label: 'Mina anteckningar', ico: '✎', tab: false },
  { path: '/referens', label: 'Referens', ico: '?', tab: false },
  { path: '/mer', label: 'Mer', ico: '…', tab: true },
  { path: '/installningar', label: 'Inställningar', ico: '⚙', tab: false },
];

function section(path: string): string {
  const first = '/' + (path.split('/')[1] ?? '');
  const map: Record<string, string> = { '/modul': '/utbildning', '/lektion': '/utbildning', '/ovning': '/utbildning', '/pass': '/' };
  return map[first] ?? first;
}

function MorePage() {
  return (
    <div>
      <div className="spread">
        <h1>Mer</h1>
        <ThemeToggle />
      </div>
      <ul className="list card">
        {NAV.filter((n) => !n.tab).map((n) => (
          <li key={n.path}>
            <a className="list-link" href={href(n.path)}>
              <span>
                {n.ico} {n.label}
              </span>
              <span className="muted">›</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function App() {
  useApplyTheme();
  const { path, parts } = useRoute();
  const sec = section(path);
  const moreActive = !NAV.find((n) => n.tab && n.path === sec);

  useEffect(() => {
    window.scrollTo(0, 0);
    const n = NAV.find((x) => x.path === sec);
    if (n && path !== '/' && path !== '/mer') update((s) => void (s.lastLocation = { path, title: n.label }));
  }, [path, sec]);

  let page: React.ReactNode;
  switch (parts[0]) {
    case undefined:
      page = <HomePage />;
      break;
    case 'uppdrag':
      page = parts[1] === 'test' ? <DiagnosticPage /> : parts[1] ? <MissionPage id={parts[1]} /> : <MissionsPage />;
      break;
    case 'pass':
      page = <DailyPage />;
      break;
    case 'utbildning':
      page = <LearnPage />;
      break;
    case 'modul':
      page = <ModulePage id={parts[1]} />;
      break;
    case 'lektion':
      page = <LessonPage id={parts[1]} />;
      break;
    case 'ovning':
      page = <ExercisePage id={parts[1]} />;
      break;
    case 'traning':
      page = <PracticePage />;
      break;
    case 'kod':
      page = <WorkshopPage id={parts[1]} />;
      break;
    case 'prov':
      page = <ExamsPage />;
      break;
    case 'projekt':
      page = <ProjectsPage id={parts[1]} />;
      break;
    case 'anteckningar':
      page = <NotesPage />;
      break;
    case 'referens':
      page = <ReferencePage />;
      break;
    case 'installningar':
      page = <SettingsPage />;
      break;
    case 'mer':
      page = <MorePage />;
      break;
    default:
      page = <p>Sidan finns inte.</p>;
  }
  const saveErr = getSaveError();

  return (
    <div className="app">
      <nav className="sidebar" aria-label="Huvudmeny">
        <div className="brand">CodeQuest C++</div>
        {NAV.filter((n) => n.path !== '/mer').map((n) => (
          <a key={n.path} href={href(n.path)} className={sec === n.path ? 'active' : ''}>
            {n.ico} {n.label}
          </a>
        ))}
        <ThemeToggle withLabel />
      </nav>
      <main className="main">
        {saveErr && <div className="banner bad">Kunde inte spara: {saveErr}. Exportera dina framsteg under Inställningar.</div>}
        <Suspense fallback={<p className="muted cursor-blink">Laddar</p>}>{page}</Suspense>
      </main>
      <nav className="tabbar" aria-label="Flikar">
        {NAV.filter((n) => n.tab).map((n) => (
          <a key={n.path} href={href(n.path)} className={(n.path === '/mer' ? moreActive : sec === n.path) ? 'active' : ''}>
            <span className="ico">{n.ico}</span>
            {n.short ?? n.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
