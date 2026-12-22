import { lazy, Suspense, useEffect } from 'react';
import { href, useRoute } from './lib/router';
import { useApplyTheme } from './lib/theme';
import { useUpdateReady } from './lib/appUpdate';
import { flushSave, getSaveError, update } from './lib/store';
import { Icon, type IconName } from './components/Icon';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemeToggle } from './components/ThemeToggle';

import { HomePage } from './pages/Home';

// Sidor laddas när de behövs, så att första laddningen på mobilen blir mindre.
const Learn = () => import('./pages/Learn');
const Course = () => import('./pages/Course');
const CoursePage = lazy(() => Course().then((m) => ({ default: m.CoursePage })));
const PartPage = lazy(() => Course().then((m) => ({ default: m.PartPage })));
const StepPage = lazy(() => Course().then((m) => ({ default: m.StepPage })));
const FreeRepeatPage = lazy(() => Course().then((m) => ({ default: m.FreeRepeatPage })));
const ModulePage = lazy(() => Learn().then((m) => ({ default: m.ModulePage })));
const LessonPage = lazy(() => Learn().then((m) => ({ default: m.LessonPage })));
const ExercisePage = lazy(() => Learn().then((m) => ({ default: m.ExercisePage })));
const MissionPage = lazy(() => import('./pages/Missions').then((m) => ({ default: m.MissionPage })));
const WorkshopPage = lazy(() => import('./pages/Workshop').then((m) => ({ default: m.WorkshopPage })));
const ProjectsPage = lazy(() => import('./pages/Projects').then((m) => ({ default: m.ProjectsPage })));
const NotesPage = lazy(() => import('./pages/Notes').then((m) => ({ default: m.NotesPage })));
const ReferencePage = lazy(() => import('./pages/Reference').then((m) => ({ default: m.ReferencePage })));
const TrainingPage = lazy(() => import('./pages/Training').then((m) => ({ default: m.TrainingPage })));
const QuickPage = lazy(() => import('./pages/Training').then((m) => ({ default: m.QuickPage })));
const MistakesPage = lazy(() => import('./pages/Training').then((m) => ({ default: m.MistakesPage })));
const VisualizePage = lazy(() => import('./pages/Visualize').then((m) => ({ default: m.VisualizePage })));
const ReviewPage = lazy(() => import('./pages/Review').then((m) => ({ default: m.ReviewPage })));
const MathPage = lazy(() => import('./pages/Math').then((m) => ({ default: m.MathPage })));
const ProfilePage = lazy(() => import('./pages/Profile').then((m) => ({ default: m.ProfilePage })));
const CreatePage = lazy(() => import('./pages/Create').then((m) => ({ default: m.CreatePage })));
const DebugPage = lazy(() => import('./pages/Debugging').then((m) => ({ default: m.DebugPage })));
const ExplainPage = lazy(() => import('./pages/FreeText').then((m) => ({ default: m.FreeTextPage })));
const HelpInfoPage = lazy(() => import('./pages/HelpInfo').then((m) => ({ default: m.HelpInfoPage })));
const SettingsPage = lazy(() => import('./pages/Settings').then((m) => ({ default: m.SettingsPage })));

/** Hämtar alla sidor i bakgrunden, så att de finns offline även om de inte har öppnats än. */
export function warmPages() {
  return Promise.allSettled([
    import('./pages/Course'),
    import('./pages/Create'),
    import('./pages/Debugging'),
    import('./pages/FreeText'),
    import('./pages/HelpInfo'),
    import('./pages/Learn'),
    import('./pages/Math'),
    import('./pages/Missions'),
    import('./pages/Notes'),
    import('./pages/Profile'),
    import('./pages/Projects'),
    import('./pages/Reference'),
    import('./pages/Review'),
    import('./pages/Settings'),
    import('./pages/Training'),
    import('./pages/Visualize'),
    import('./pages/Workshop'),
  ]);
}

const NAV: { path: string; label: string; short?: string; ico: IconName; tab: boolean }[] = [
  { path: '/', label: 'Hem', ico: 'hem', tab: true },
  { path: '/kurs', label: 'Kursen', ico: 'kurs', tab: true },
  { path: '/kod', label: 'Studio', ico: 'studio', tab: true },
  { path: '/traning', label: 'Träning', ico: 'traning', tab: true },
  { path: '/mer', label: 'Mer', ico: 'mer', tab: true },
  { path: '/skapa', label: 'Bygg något', ico: 'bygg', tab: false },
  { path: '/felsok', label: 'Felsökning', ico: 'felsok', tab: false },
  { path: '/forklara', label: 'Förklara med egna ord', ico: 'forklara', tab: false },
  { path: '/misstag', label: 'Mina misstag', ico: 'misstag', tab: false },
  { path: '/matte', label: 'Spelmatematik', ico: 'matte', tab: false },
  { path: '/granska', label: 'Granska AI-kod', ico: 'granska', tab: false },
  { path: '/visualisera', label: 'Visualiseringar', ico: 'visualisera', tab: false },
  { path: '/profil', label: 'Kunskapsprofil', ico: 'profil', tab: false },
  { path: '/projekt', label: 'Projekt', ico: 'projekt', tab: false },
  { path: '/anteckningar', label: 'Mina anteckningar', ico: 'anteckningar', tab: false },
  { path: '/referens', label: 'Referens', ico: 'referens', tab: false },
  { path: '/hjalpen', label: 'Hjälpen och AI', ico: 'hjalp', tab: false },
  { path: '/installningar', label: 'Inställningar', ico: 'installningar', tab: false },
];

function section(path: string): string {
  const first = '/' + (path.split('/')[1] ?? '');
  const map: Record<string, string> = { '/steg': '/kurs', '/modul': '/kurs', '/lektion': '/kurs', '/ovning': '/kurs', '/uppdrag': '/kurs', '/repetition': '/kurs', '/pass': '/traning', '/snabb': '/traning' };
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
              <span className="with-icon">
                <Icon name={n.ico} /> {n.label}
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
  const { path, parts, query } = useRoute();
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
    case 'kurs':
      page = parts[1] ? <PartPage id={parts[1]} /> : <CoursePage />;
      break;
    case 'steg':
      page = <StepPage id={parts[1]} />;
      break;
    case 'repetition':
      page = <FreeRepeatPage />;
      break;
    case 'uppdrag':
      page = parts[1] && parts[1] !== 'test' ? <MissionPage id={parts[1]} /> : <CoursePage />;
      break;
    // Gamla flikar finns nu i kursen.
    case 'traning':
      page = <TrainingPage daily={false} query={query} />;
      break;
    case 'pass':
      page = <TrainingPage daily query={query} />;
      break;
    case 'snabb':
      page = <QuickPage />;
      break;
    case 'misstag':
      page = <MistakesPage />;
      break;
    case 'utbildning':
    case 'prov':
      page = <CoursePage />;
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
    case 'kod':
      page = <WorkshopPage id={parts[1]} />;
      break;
    case 'skapa':
      page = <CreatePage />;
      break;
    case 'felsok':
      page = <DebugPage id={parts[1]} />;
      break;
    case 'forklara':
      page = <ExplainPage id={parts[1]} />;
      break;
    case 'hjalpen':
      page = <HelpInfoPage />;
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
    case 'matte':
      page = <MathPage id={parts[1]} />;
      break;
    case 'granska':
      page = <ReviewPage />;
      break;
    case 'visualisera':
      page = <VisualizePage id={parts[1]} />;
      break;
    case 'profil':
      page = <ProfilePage sub={parts[1]} />;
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
  const newVersion = useUpdateReady();

  return (
    <div className="app">
      <nav className="sidebar" aria-label="Huvudmeny">
        <div className="brand">CodeQuest C++</div>
        {NAV.filter((n) => n.path !== '/mer').map((n) => (
          <a key={n.path} href={href(n.path)} className={sec === n.path ? 'active' : ''}>
            <Icon name={n.ico} size={18} /> {n.label}
          </a>
        ))}
        <ThemeToggle withLabel />
      </nav>
      <main className="main">
        {saveErr && <div className="banner bad">Kunde inte spara. {saveErr} Exportera dina framsteg under Inställningar.</div>}
        {newVersion && (
          <div className="banner info spread" role="status">
            <span>En ny version av appen är klar.</span>
            <button
              className="btn small"
              onClick={() => {
                flushSave();
                location.reload();
              }}
            >
              Visa den
            </button>
          </div>
        )}
        <ErrorBoundary resetKey={path}>
          <Suspense fallback={<p className="muted cursor-blink">Laddar</p>}>{page}</Suspense>
        </ErrorBoundary>
      </main>
      <nav className="tabbar" aria-label="Flikar">
        {NAV.filter((n) => n.tab).map((n) => (
          <a key={n.path} href={href(n.path)} className={(n.path === '/mer' ? moreActive : sec === n.path) ? 'active' : ''}>
            <Icon name={n.ico} size={22} />
            {n.short ?? n.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
