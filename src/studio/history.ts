// Lokal versionshistorik för Studion. Ligger i IndexedDB, skild från studieresultaten, så att många
// versioner aldrig kan fylla localStorage och hindra att framstegen sparas.
import type { ProjectFile } from '../lib/store';

export interface Version {
  id: number;
  projectId: string;
  at: string;
  label: string;
  code: string;
  files: ProjectFile[];
}

const DB = 'codequest-historik';
const STORE = 'versioner';
export const MAX_VERSIONS = 40;

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      const s = r.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      s.createIndex('projectId', 'projectId');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

const done = <T>(r: IDBRequest<T>) =>
  new Promise<T>((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });

export async function listVersions(projectId: string): Promise<Version[]> {
  const db = await open();
  try {
    const all = await done(db.transaction(STORE).objectStore(STORE).index('projectId').getAll(projectId) as IDBRequest<Version[]>);
    return all.sort((a, b) => b.id - a.id);
  } finally {
    db.close();
  }
}

export function sameContent(a: Pick<Version, 'code' | 'files'>, b: Pick<Version, 'code' | 'files'>): boolean {
  return a.code === b.code && a.files.length === b.files.length && a.files.every((f, i) => f.name === b.files[i].name && f.code === b.files[i].code);
}

/** Sparar en version. Ingenting sparas om inget har ändrats sedan den senaste. */
export async function saveVersion(v: Omit<Version, 'id' | 'at'>): Promise<boolean> {
  const old = await listVersions(v.projectId);
  if (old[0] && sameContent(old[0], v)) return false;
  const db = await open();
  try {
    const store = db.transaction(STORE, 'readwrite').objectStore(STORE);
    await done(store.add({ ...v, at: new Date().toISOString() }));
    for (const x of old.slice(MAX_VERSIONS - 1)) store.delete(x.id);
    return true;
  } finally {
    db.close();
  }
}

export async function deleteVersions(projectId: string): Promise<void> {
  const ids = (await listVersions(projectId)).map((v) => v.id);
  const db = await open();
  try {
    const store = db.transaction(STORE, 'readwrite').objectStore(STORE);
    await Promise.all(ids.map((id) => done(store.delete(id))));
  } finally {
    db.close();
  }
}
