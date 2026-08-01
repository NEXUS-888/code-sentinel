import { Project, ProjectFile, Similarity, ProjectTelemetry } from '@/types';

export interface FileFingerprint {
  project_id: number;
  file_id: number;
  file_path: string;
  hashes: number[];
}

const DB_NAME = 'CodeSentinelDB';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      request.onupgradeneeded = (e) => {
        const db = request.result;
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('files')) {
          const fileStore = db.createObjectStore('files', { keyPath: 'id' });
          fileStore.createIndex('project_id', 'project_id', { unique: false });
        }
        if (!db.objectStoreNames.contains('fingerprints')) {
          const fpStore = db.createObjectStore('fingerprints', { keyPath: 'file_id' });
          fpStore.createIndex('project_id', 'project_id', { unique: false });
        }
        if (!db.objectStoreNames.contains('telemetry')) {
          db.createObjectStore('telemetry', { keyPath: 'project_id' });
        }
        if (!db.objectStoreNames.contains('similarities')) {
          const simStore = db.createObjectStore('similarities', { keyPath: 'id' });
          simStore.createIndex('project_a_id', 'project_a_id', { unique: false });
          simStore.createIndex('project_b_id', 'project_b_id', { unique: false });
        }
      };
    });
  }
  return dbPromise;
}

export const dbService = {
  // Projects
  async getAllProjects(): Promise<Project[]> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('projects', 'readonly');
      const store = tx.objectStore('projects');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async getProject(id: number): Promise<Project | null> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('projects', 'readonly');
      const store = tx.objectStore('projects');
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },

  async saveProject(project: Project): Promise<void> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('projects', 'readwrite');
      const store = tx.objectStore('projects');
      const req = store.put(project);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  // Files
  async getProjectFiles(projectId: number): Promise<ProjectFile[]> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('files', 'readonly');
      const store = tx.objectStore('files');
      const index = store.index('project_id');
      const req = index.getAll(projectId);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async saveProjectFiles(files: ProjectFile[]): Promise<void> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      const store = tx.objectStore('files');
      let completed = 0;
      if (files.length === 0) return resolve();
      for (const f of files) {
        const req = store.put(f);
        req.onsuccess = () => {
          completed++;
          if (completed === files.length) resolve();
        };
        req.onerror = () => reject(req.error);
      }
    });
  },

  // Fingerprints
  async getProjectFingerprints(projectId: number): Promise<FileFingerprint[]> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('fingerprints', 'readonly');
      const store = tx.objectStore('fingerprints');
      const index = store.index('project_id');
      const req = index.getAll(projectId);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async getAllFingerprints(): Promise<FileFingerprint[]> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('fingerprints', 'readonly');
      const store = tx.objectStore('fingerprints');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async saveFingerprints(fps: FileFingerprint[]): Promise<void> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('fingerprints', 'readwrite');
      const store = tx.objectStore('fingerprints');
      if (fps.length === 0) return resolve();
      let completed = 0;
      for (const fp of fps) {
        const req = store.put(fp);
        req.onsuccess = () => {
          completed++;
          if (completed === fps.length) resolve();
        };
        req.onerror = () => reject(req.error);
      }
    });
  },

  // Telemetry
  async getProjectTelemetry(projectId: number): Promise<ProjectTelemetry | null> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('telemetry', 'readonly');
      const store = tx.objectStore('telemetry');
      const req = store.get(projectId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },

  async saveProjectTelemetry(telemetry: ProjectTelemetry): Promise<void> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('telemetry', 'readwrite');
      const store = tx.objectStore('telemetry');
      const req = store.put(telemetry);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  // Similarities
  async getAllSimilarities(): Promise<Similarity[]> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('similarities', 'readonly');
      const store = tx.objectStore('similarities');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async saveSimilarities(similarities: Similarity[]): Promise<void> {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('similarities', 'readwrite');
      const store = tx.objectStore('similarities');
      if (similarities.length === 0) return resolve();
      let completed = 0;
      for (const sim of similarities) {
        const req = store.put(sim);
        req.onsuccess = () => {
          completed++;
          if (completed === similarities.length) resolve();
        };
        req.onerror = () => reject(req.error);
      }
    });
  },

  async clearAllData(): Promise<void> {
    const db = await getDB();
    const stores = ['projects', 'files', 'fingerprints', 'telemetry', 'similarities'];
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, 'readwrite');
      let completed = 0;
      stores.forEach(s => {
        const req = tx.objectStore(s).clear();
        req.onsuccess = () => {
          completed++;
          if (completed === stores.length) resolve();
        };
        req.onerror = () => reject(req.error);
      });
    });
  }
};
