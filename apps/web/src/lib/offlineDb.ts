import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface PendingAttemptRecord {
  clientAttemptId: string;
  contentItemId: string;
  roadmapItemId?: string | null;
  skill: string;
  answers: Record<string, unknown>;
  scoreRaw: number;
  scoreMax: number;
  timeSec: number;
  createdAt: string;
}

export interface CachedExerciseRecord {
  id: string;
  skill: string;
  type: string;
  band: number;
  payload: Record<string, unknown>;
  cachedAt: string;
}

interface IeltsOfflineSchema extends DBSchema {
  pendingAttempts: {
    key: string;
    value: PendingAttemptRecord;
    indexes: { 'by-createdAt': string };
  };
  cachedExercises: {
    key: string;
    value: CachedExerciseRecord;
    indexes: { 'by-skill': string };
  };
}

let dbPromise: Promise<IDBPDatabase<IeltsOfflineSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<IeltsOfflineSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<IeltsOfflineSchema>('ielts-offline-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('pendingAttempts')) {
          const attemptsStore = db.createObjectStore('pendingAttempts', {
            keyPath: 'clientAttemptId',
          });
          attemptsStore.createIndex('by-createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('cachedExercises')) {
          const exercisesStore = db.createObjectStore('cachedExercises', {
            keyPath: 'id',
          });
          exercisesStore.createIndex('by-skill', 'skill');
        }
      },
    });
  }
  return dbPromise;
}

export async function queueOfflineAttempt(attempt: PendingAttemptRecord): Promise<void> {
  const db = await getDb();
  await db.put('pendingAttempts', attempt);
}

export async function getPendingAttempts(): Promise<PendingAttemptRecord[]> {
  const db = await getDb();
  return db.getAllFromIndex('pendingAttempts', 'by-createdAt');
}

export async function removePendingAttempt(clientAttemptId: string): Promise<void> {
  const db = await getDb();
  await db.delete('pendingAttempts', clientAttemptId);
}

export async function cacheExercise(record: CachedExerciseRecord): Promise<void> {
  const db = await getDb();
  await db.put('cachedExercises', record);
}
