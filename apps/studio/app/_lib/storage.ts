// Projects and their media, kept in this browser (IndexedDB: it works in every browser and in insecure contexts too).
// Nothing is sent anywhere. Cloud save comes later, behind sign-in.
import { createProject, type Project } from '@diamotion/engine';
import { DEFAULT_PROJECT_NAME } from './strings';
import { newId } from './id';

const DB_NAME = 'diamotion-studio';
const DB_VERSION = 1;

export interface ProjectRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  durationUs: number;
  /** A small picture of the first video frame, for the projects page. */
  poster: Blob | null;
  project: Project;
  /** Set while the project is in Deleted. It is removed for good TRASH_DAYS after this. */
  deletedAt?: number;
}

export const TRASH_DAYS = 30;
const DAY = 86_400_000;

/** How a media file is kept: a copy inside the browser, or a link to the original file (Chromium only). */
export type MediaMode = 'copy' | 'link';

export interface MediaRecord {
  /** `${projectId}:${mediaId}` */
  key: string;
  projectId: string;
  mediaId: string;
  mode: MediaMode;
  name: string;
  size: number;
  type: string;
  blob?: Blob;
  handle?: FileSystemFileHandle;
}

let opening: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('media')) d.createObjectStore('media', { keyPath: 'key' }).createIndex('projectId', 'projectId');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { opening = null; reject(req.error ?? new Error('IndexedDB could not be opened')); };
    req.onblocked = () => { opening = null; reject(new Error('IndexedDB is blocked by another tab')); };
  });
  return opening;
}

/** Runs one transaction and resolves when it has committed (not just when the request succeeded). */
async function tx<T>(stores: string[], mode: IDBTransactionMode, work: (t: IDBTransaction) => IDBRequest<T> | Promise<T> | void): Promise<T | undefined> {
  const d = await db();
  return new Promise<T | undefined>((resolve, reject) => {
    const t = d.transaction(stores, mode);
    let result: T | undefined;
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error ?? new Error('transaction aborted'));
    const r = work(t);
    if (r && 'onsuccess' in r) r.onsuccess = () => { result = r.result; };
  });
}

// ---- projects

export async function listProjects(): Promise<ProjectRecord[]> {
  const all = (await tx<ProjectRecord[]>(['projects'], 'readonly', (t) => t.objectStore('projects').getAll())) ?? [];
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export const getProject = (id: string) => tx<ProjectRecord>(['projects'], 'readonly', (t) => t.objectStore('projects').get(id));

/** Saves a project. Whether it is in Deleted is not the editor's to change: an open tab cannot bring it back. */
export async function saveProject(rec: ProjectRecord): Promise<void> {
  await tx(['projects'], 'readwrite', (t) => {
    const store = t.objectStore('projects');
    const old = store.get(rec.id);
    old.onsuccess = () => {
      const { deletedAt } = (old.result ?? {}) as Partial<ProjectRecord>;
      store.put(deletedAt ? { ...rec, deletedAt } : rec);
    };
  });
}

async function setDeleted(id: string, deletedAt?: number): Promise<void> {
  await tx(['projects'], 'readwrite', (t) => {
    const store = t.objectStore('projects');
    const get = store.get(id);
    get.onsuccess = () => {
      if (!get.result) return;
      const { deletedAt: _, ...rec } = get.result as ProjectRecord;
      store.put(deletedAt ? { ...rec, deletedAt } : rec);
    };
  });
}

export const trashProject = (id: string) => setDeleted(id, Date.now());
export const restoreProject = (id: string) => setDeleted(id);

/** Days a deleted project has left. */
export const daysLeft = (deletedAt: number) => Math.max(0, Math.ceil((deletedAt + TRASH_DAYS * DAY - Date.now()) / DAY));

/** Removes what has been in Deleted for too long. Runs when the projects page opens: nothing runs while the browser is closed. */
export async function purgeExpired(): Promise<void> {
  for (const p of await listProjects()) if (p.deletedAt && daysLeft(p.deletedAt) === 0) await deleteProject(p.id);
}

/** A new empty project, saved, so that it shows on the projects page even before the first edit. */
export async function createBlankProject(): Promise<string> {
  const id = newId();
  const now = Date.now();
  await saveProject({ id, name: DEFAULT_PROJECT_NAME, createdAt: now, updatedAt: now, durationUs: 0, poster: null, project: createProject({ id, name: DEFAULT_PROJECT_NAME }) });
  return id;
}

export async function renameProjectRecord(id: string, name: string): Promise<void> {
  const rec = await getProject(id);
  if (!rec) return;
  await saveProject({ ...rec, name, updatedAt: Date.now(), project: { ...rec.project, name } });
}

/** Removes a project and every media file kept for it. */
export async function deleteProject(id: string): Promise<void> {
  await tx(['projects', 'media'], 'readwrite', (t) => {
    t.objectStore('projects').delete(id);
    const media = t.objectStore('media');
    const cursor = media.index('projectId').openKeyCursor(IDBKeyRange.only(id));
    cursor.onsuccess = () => {
      const c = cursor.result;
      if (c) { media.delete(c.primaryKey); c.continue(); }
    };
  });
}

/** A copy of a project under a new id, with its media. Copies of media take space; links are only copied as links. */
export async function duplicateProject(id: string, copyName: (name: string) => string): Promise<string | null> {
  const rec = await getProject(id);
  if (!rec) return null;
  const nid = newId();
  const now = Date.now();
  const name = copyName(rec.name);
  const media = await listMedia(id);
  await saveProject({ ...rec, id: nid, name, createdAt: now, updatedAt: now, project: { ...rec.project, id: nid, name } });
  for (const m of media) await putMedia({ ...m, key: mediaKey(nid, m.mediaId), projectId: nid });
  return nid;
}

// ---- media

export const mediaKey = (projectId: string, mediaId: string) => `${projectId}:${mediaId}`;

export const getMedia = (projectId: string, mediaId: string) => tx<MediaRecord>(['media'], 'readonly', (t) => t.objectStore('media').get(mediaKey(projectId, mediaId)));

export async function listMedia(projectId: string): Promise<MediaRecord[]> {
  return (await tx<MediaRecord[]>(['media'], 'readonly', (t) => t.objectStore('media').index('projectId').getAll(IDBKeyRange.only(projectId)))) ?? [];
}

export async function putMedia(rec: MediaRecord): Promise<void> {
  await tx(['media'], 'readwrite', (t) => t.objectStore('media').put(rec));
}

export async function deleteMedia(projectId: string, mediaId: string): Promise<void> {
  await tx(['media'], 'readwrite', (t) => t.objectStore('media').delete(mediaKey(projectId, mediaId)));
}

// ---- cleaning up

export interface StorageReport {
  projects: number;
  /** Bytes of media copied into the browser. Linked files take none. */
  mediaBytes: number;
  trash: { count: number; bytes: number };
  unused: { count: number; bytes: number; keys: string[] };
}

/**
 * What is stored, and what nothing uses any more: media of a missing project, or media its project no longer lists.
 * The open project is skipped, because undo can still bring a removed file back.
 */
export async function storageReport(openId?: string): Promise<StorageReport> {
  const projects = await listProjects();
  const media = (await tx<MediaRecord[]>(['media'], 'readonly', (t) => t.objectStore('media').getAll())) ?? [];
  const byId = new Map(projects.map((p) => [p.id, p]));
  const report: StorageReport = { projects: projects.filter((p) => !p.deletedAt).length, mediaBytes: 0, trash: { count: projects.filter((p) => p.deletedAt).length, bytes: 0 }, unused: { count: 0, bytes: 0, keys: [] } };
  for (const m of media) {
    const bytes = m.blob?.size ?? 0;
    const owner = byId.get(m.projectId);
    report.mediaBytes += bytes;
    if (owner?.deletedAt) report.trash.bytes += bytes;
    else if (!owner || (m.projectId !== openId && !(m.mediaId in owner.project.media))) {
      report.unused.count++;
      report.unused.bytes += bytes;
      report.unused.keys.push(m.key);
    }
  }
  return report;
}

export async function emptyTrash(): Promise<void> {
  for (const p of await listProjects()) if (p.deletedAt) await deleteProject(p.id);
}

export async function removeUnused(openId?: string): Promise<void> {
  const { unused } = await storageReport(openId); // measured again: the shown numbers may be old
  await tx(['media'], 'readwrite', (t) => { for (const key of unused.keys) t.objectStore('media').delete(key); });
}

/** Every project and every stored file. Original files on the device are never touched. */
export async function deleteAllData(): Promise<void> {
  await tx(['projects', 'media'], 'readwrite', (t) => {
    t.objectStore('projects').clear();
    t.objectStore('media').clear();
  });
}

/** The studio's own preferences and saved templates, back to how a first visit finds them. */
export function resetPreferences(): void {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('diamotion.')) localStorage.removeItem(key);
  } catch { /* storage is blocked, so there is nothing kept */ }
}

// ---- how media is kept

const PREF_KEY = 'diamotion.studio.media-storage';

/** Linking to the original files needs the File System Access API (Chromium, secure contexts). */
export const canLinkMedia = (): boolean => typeof window !== 'undefined' && typeof (window as { showOpenFilePicker?: unknown }).showOpenFilePicker === 'function';

export function readMediaMode(): MediaMode {
  try { return canLinkMedia() && localStorage.getItem(PREF_KEY) === 'link' ? 'link' : 'copy'; } catch { return 'copy'; }
}
export function writeMediaMode(mode: MediaMode): void {
  try { localStorage.setItem(PREF_KEY, mode); } catch { /* the choice still holds for this visit */ }
}

/** Asks the browser not to evict this site's data when space runs low. Best effort. */
export async function requestPersistence(): Promise<void> {
  try { await navigator.storage?.persist?.(); } catch { /* not available */ }
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e?.usage !== undefined && e.quota ? { usage: e.usage, quota: e.quota } : null;
  } catch { return null; }
}

// ---- picking files (a handle lets a project link to the original instead of copying it)

export interface Picked { file: File; handle?: FileSystemFileHandle }

type Picker = (o?: { multiple?: boolean; types?: { description?: string; accept: Record<string, string[]> }[] }) => Promise<FileSystemFileHandle[]>;

/** The browser's own file picker, returning handles where the browser gives them. Resolves to [] when cancelled. */
export async function pickMedia(multiple: boolean): Promise<Picked[]> {
  const show = (window as { showOpenFilePicker?: Picker }).showOpenFilePicker;
  if (show) {
    try {
      const handles = await show({ multiple, types: [{ description: 'Video and audio', accept: { 'video/*': ['.mp4', '.mov', '.m4v'], 'audio/*': ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac'] } }] });
      return Promise.all(handles.map(async (handle) => ({ file: await handle.getFile(), handle })));
    } catch {
      return []; // cancelled
    }
  }
  return new Promise<Picked[]>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = multiple;
    input.accept = 'video/*,audio/*,.mp4,.mov,.m4v,.mp3,.wav,.m4a,.aac,.ogg,.flac';
    input.onchange = () => resolve([...(input.files ?? [])].map((file) => ({ file })));
    input.oncancel = () => resolve([]);
    input.click();
  });
}

type PermissionHandle = FileSystemFileHandle & { queryPermission?(d: { mode: 'read' }): Promise<PermissionState>; requestPermission?(d: { mode: 'read' }): Promise<PermissionState> };

/** Whether a linked file can be read now. Asking (`ask`) must happen inside a click. */
export async function handleAccess(handle: FileSystemFileHandle, ask: boolean): Promise<boolean> {
  const h = handle as PermissionHandle;
  try {
    if ((await h.queryPermission?.({ mode: 'read' })) === 'granted') return true;
    return ask && (await h.requestPermission?.({ mode: 'read' })) === 'granted';
  } catch { return false; }
}
