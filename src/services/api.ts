import { 
  Project, 
  ProjectFile, 
  Similarity, 
  ProjectTelemetry, 
  ComparisonResult,
  UploadResponse 
} from '@/types';
import { dbService, FileFingerprint } from './storage';
import { 
  normalizeCode, 
  computeWinnowedFingerprints, 
  filterBoilerplateHashes,
  computeSimilarityScores, 
  findMatchingSegments,
  parseGitTelemetry 
} from './analysisEngine';
import JSZip from 'jszip';

// Extension to Language mapping
const LANG_MAP: Record<string, string> = {
  py: 'Python',
  js: 'JavaScript',
  ts: 'TypeScript',
  tsx: 'TypeScript',
  jsx: 'JavaScript',
  java: 'Java',
  cpp: 'C++',
  cc: 'C++',
  c: 'C',
  cs: 'C#',
  go: 'Go',
  rs: 'Rust',
  php: 'PHP',
  rb: 'Ruby',
  html: 'HTML',
  css: 'CSS',
};

const IGNORED_DIRS = ['node_modules', 'dist', 'build', '.git', '.idea', '.vscode', '__pycache__', 'vendor'];
const IGNORED_EXTS = ['png', 'jpg', 'jpeg', 'gif', 'svg', 'ico', 'pdf', 'zip', 'tar', 'gz', 'exe', 'dll', 'so', 'dylib', 'lock'];

export const api = {
  // Projects
  async getProjects(): Promise<Project[]> {
    const projects = await dbService.getAllProjects();
    if (projects.length === 0) {
      // Auto seed benchmark dataset on first load
      await this.loadBenchmarkData();
      return await dbService.getAllProjects();
    }
    return projects.sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime());
  },

  async getProject(id: number): Promise<Project | null> {
    return await dbService.getProject(id);
  },

  async getProjectFiles(id: number): Promise<ProjectFile[]> {
    return await dbService.getProjectFiles(id);
  },

  // Telemetry
  async getProjectTelemetry(id: number): Promise<ProjectTelemetry | null> {
    return await dbService.getProjectTelemetry(id);
  },

  // Similarities
  async getSimilarities(minScore = 0, limit = 50, offset = 0): Promise<Similarity[]> {
    const similarities = await dbService.getAllSimilarities();
    return similarities
      .filter(s => s.suspicion_score >= minScore)
      .sort((a, b) => b.suspicion_score - a.suspicion_score)
      .slice(offset, offset + limit);
  },

  async getProjectSimilarities(id: number): Promise<Similarity[]> {
    const similarities = await dbService.getAllSimilarities();
    return similarities.filter(s => s.project_a_id === id || s.project_b_id === id);
  },

  async getComparison(projectAId: number, projectBId: number): Promise<ComparisonResult | null> {
    const [projectA, projectB, filesA, filesB, similarities] = await Promise.all([
      dbService.getProject(projectAId),
      dbService.getProject(projectBId),
      dbService.getProjectFiles(projectAId),
      dbService.getProjectFiles(projectBId),
      dbService.getAllSimilarities()
    ]);

    if (!projectA || !projectB) return null;

    const similarity = similarities.find(
      s => (s.project_a_id === projectAId && s.project_b_id === projectBId) ||
           (s.project_a_id === projectBId && s.project_b_id === projectAId)
    );

    const allFps = await dbService.getAllFingerprints();
    const fpMap = new Map<number, number[]>();
    allFps.forEach(fp => fpMap.set(fp.file_id, fp.hashes));

    const fileComparisons = [];

    for (const fileA of filesA) {
      const hashA = fpMap.get(fileA.id) || [];
      let bestMatch: { fileB: ProjectFile; jaccard: number; containment: number } | null = null;

      for (const fileB of filesB) {
        if (fileA.language !== fileB.language) continue;
        const hashB = fpMap.get(fileB.id) || [];
        const { jaccard, containment } = computeSimilarityScores(hashA, hashB);

        if (!bestMatch || jaccard > bestMatch.jaccard) {
          bestMatch = { fileB, jaccard, containment };
        }
      }

      if (bestMatch && bestMatch.jaccard > 0.15) {
        const segments = findMatchingSegments(fileA.raw_content, bestMatch.fileB.raw_content);
        fileComparisons.push({
          file_a_path: fileA.path,
          file_b_path: bestMatch.fileB.path,
          similarity: bestMatch.jaccard,
          matching_segments: segments,
        });
      }
    }

    fileComparisons.sort((a, b) => b.similarity - a.similarity);

    return {
      project_a: projectA,
      project_b: projectB,
      avg_similarity: similarity ? similarity.avg_similarity : (fileComparisons.length > 0 ? fileComparisons[0].similarity * 0.7 : 0),
      max_similarity: similarity ? similarity.max_similarity : (fileComparisons.length > 0 ? fileComparisons[0].similarity : 0),
      matching_file_count: similarity ? similarity.matching_file_count : fileComparisons.length,
      suspicion_score: similarity ? similarity.suspicion_score : (fileComparisons.length > 0 ? fileComparisons[0].similarity : 0),
      file_comparisons: fileComparisons,
    };
  },

  // Real ZIP Project Upload & Analysis Engine
  async uploadProject(name: string, file: File): Promise<UploadResponse> {
    const zip = await JSZip.loadAsync(file);
    const existingProjects = await dbService.getAllProjects();
    const newProjectId = Date.now();

    const extractedFiles: { path: string; content: string; ext: string }[] = [];
    const gitLogEntries: string[] = [];

    // 1. Unzip & Extract Code Files
    for (const relativePath of Object.keys(zip.files)) {
      const zipEntry = zip.files[relativePath];
      if (zipEntry.dir) continue;

      const pathParts = relativePath.split('/');
      if (pathParts.some(part => IGNORED_DIRS.includes(part))) {
        if (relativePath.includes('.git/logs/HEAD')) {
          const logContent = await zipEntry.async('string');
          gitLogEntries.push(...logContent.split('\n').filter(Boolean));
        }
        continue;
      }

      const ext = relativePath.split('.').pop()?.toLowerCase() || '';
      if (IGNORED_EXTS.includes(ext)) continue;
      if (!LANG_MAP[ext]) continue;

      const content = await zipEntry.async('string');
      if (content.trim()) {
        extractedFiles.push({ path: relativePath, content, ext });
      }
    }

    if (extractedFiles.length === 0) {
      throw new Error('No valid source code files found in the uploaded ZIP file.');
    }

    const detectedLanguages = Array.from(new Set(extractedFiles.map(f => LANG_MAP[f.ext]))).filter(Boolean);

    // Save Project Record
    const project: Project = {
      id: newProjectId,
      name: name.trim() || file.name.replace('.zip', ''),
      uploaded_at: new Date().toISOString(),
      has_git_telemetry: gitLogEntries.length > 0,
      languages: detectedLanguages,
      file_count: extractedFiles.length,
    };

    await dbService.saveProject(project);

    // Save Telemetry
    const telemetry = parseGitTelemetry(gitLogEntries, newProjectId);
    await dbService.saveProjectTelemetry(telemetry);

    // 2. Tokenize & Winnow Fingerprints for New Project
    const projectFiles: ProjectFile[] = [];
    const newFingerprints: FileFingerprint[] = [];

    let fileIdCounter = newProjectId * 100;
    const allCorpusFingerprints = await dbService.getAllFingerprints();
    const corpusCount = existingProjects.length + 1;

    for (const ef of extractedFiles) {
      fileIdCounter++;
      const lang = LANG_MAP[ef.ext] || 'Text';
      const tokenStream = normalizeCode(ef.content, lang);
      const rawHashes = computeWinnowedFingerprints(tokenStream);

      // Apply Dual-Layer Boilerplate Filter
      const filteredHashes = filterBoilerplateHashes(allCorpusFingerprints, rawHashes, corpusCount);

      projectFiles.push({
        id: fileIdCounter,
        project_id: newProjectId,
        path: ef.path,
        language: lang,
        raw_content: ef.content,
        normalized_tokens: tokenStream.join(' '),
      });

      newFingerprints.push({
        project_id: newProjectId,
        file_id: fileIdCounter,
        file_path: ef.path,
        hashes: filteredHashes,
      });
    }

    await dbService.saveProjectFiles(projectFiles);
    await dbService.saveFingerprints(newFingerprints);

    // 3. Incremental O(N) Cross-Project Similarity Matrix Update
    const newSimilarities: Similarity[] = [];
    let simIdCounter = Date.now();

    for (const existingProj of existingProjects) {
      const existingFps = await dbService.getProjectFingerprints(existingProj.id);
      
      let maxJaccard = 0;
      let totalJaccard = 0;
      let maxContainment = 0;
      let matchingFileCount = 0;

      for (const newFp of newFingerprints) {
        for (const existFp of existingFps) {
          const { jaccard, containment } = computeSimilarityScores(newFp.hashes, existFp.hashes);
          if (jaccard > 0.15) {
            matchingFileCount++;
            if (jaccard > maxJaccard) maxJaccard = jaccard;
            if (containment > maxContainment) maxContainment = containment;
            totalJaccard += jaccard;
          }
        }
      }

      const pairCount = Math.max(1, newFingerprints.length);
      const avgJaccard = totalJaccard / pairCount;

      // Composite Suspicion Score Formula: 50% Max Jaccard + 30% Avg Jaccard + 20% Peak Containment
      const suspicionScore = (0.50 * maxJaccard) + (0.30 * avgJaccard) + (0.20 * maxContainment);

      if (suspicionScore > 0.10) {
        simIdCounter++;
        newSimilarities.push({
          id: simIdCounter,
          project_a_id: existingProj.id,
          project_b_id: newProjectId,
          project_a_name: existingProj.name,
          project_b_name: project.name,
          avg_similarity: parseFloat(avgJaccard.toFixed(2)),
          max_similarity: parseFloat(maxJaccard.toFixed(2)),
          matching_file_count: matchingFileCount,
          suspicion_score: parseFloat(suspicionScore.toFixed(2)),
          created_at: new Date().toISOString(),
        });
      }
    }

    if (newSimilarities.length > 0) {
      await dbService.saveSimilarities(newSimilarities);
    }

    return {
      project_id: newProjectId,
      name: project.name,
      file_count: project.file_count,
      languages: project.languages,
      has_git_telemetry: project.has_git_telemetry,
    };
  },

  // Reset / Benchmark Seed Data
  async clearAllData(): Promise<void> {
    await dbService.clearAllData();
  },

  async loadBenchmarkData(): Promise<void> {
    await dbService.clearAllData();

    const sampleAId = 101;
    const sampleBId = 102;
    const sampleCId = 103;

    // Sample Project A
    const projA: Project = {
      id: sampleAId,
      name: 'team-alpha-auth-service',
      uploaded_at: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
      has_git_telemetry: true,
      languages: ['Python', 'JavaScript'],
      file_count: 3,
    };

    // Sample Project B (High similarity clone of A)
    const projB: Project = {
      id: sampleBId,
      name: 'submission-beta-clone',
      uploaded_at: new Date(Date.now() - 3600000 * 12).toISOString(),
      has_git_telemetry: false,
      languages: ['Python'],
      file_count: 2,
    };

    // Sample Project C (Independent clean project)
    const projC: Project = {
      id: sampleCId,
      name: 'gamma-unique-processor',
      uploaded_at: new Date(Date.now() - 3600000 * 4).toISOString(),
      has_git_telemetry: true,
      languages: ['TypeScript'],
      file_count: 2,
    };

    await dbService.saveProject(projA);
    await dbService.saveProject(projB);
    await dbService.saveProject(projC);

    // Code files
    const pyCodeA = `
import hashlib
import time

def hash_password(password: str, salt: str = "default_salt") -> str:
    """Hashes user password using SHA-256 with salt."""
    salted = (password + salt).encode('utf-8')
    return hashlib.sha256(salted).hexdigest()

def verify_user(username, secret_pass):
    print("Verifying user authentication...")
    hashed = hash_password(secret_pass)
    if username == "admin" and len(hashed) > 10:
        return True
    return False
`.trim();

    const pyCodeB = `
# Plagiarized function with renamed variables
import hashlib

def generate_pwd_hash(user_pass: str, key_salt: str = "default_salt") -> str:
    # Encodes pass with salt
    val = (user_pass + key_salt).encode('utf-8')
    return hashlib.sha256(val).hexdigest()

def authenticate_member(user_id, raw_key):
    print("Verifying user authentication...")
    computed = generate_pwd_hash(raw_key)
    if user_id == "admin" and len(computed) > 10:
        return True
    return False
`.trim();

    const tsCodeC = `
export class DataQueue<T> {
  private items: T[] = [];

  enqueue(item: T): void {
    this.items.push(item);
  }

  dequeue(): T | undefined {
    return this.items.shift();
  }
}
`.trim();

    const files: ProjectFile[] = [
      { id: 1001, project_id: sampleAId, path: 'src/auth.py', language: 'Python', raw_content: pyCodeA, normalized_tokens: normalizeCode(pyCodeA, 'Python').join(' ') },
      { id: 1002, project_id: sampleBId, path: 'auth_handler.py', language: 'Python', raw_content: pyCodeB, normalized_tokens: normalizeCode(pyCodeB, 'Python').join(' ') },
      { id: 1003, project_id: sampleCId, path: 'queue.ts', language: 'TypeScript', raw_content: tsCodeC, normalized_tokens: normalizeCode(tsCodeC, 'TypeScript').join(' ') },
    ];

    await dbService.saveProjectFiles(files);

    const fps: FileFingerprint[] = files.map(f => ({
      project_id: f.project_id,
      file_id: f.id,
      file_path: f.path,
      hashes: computeWinnowedFingerprints(f.normalized_tokens.split(' '))
    }));

    await dbService.saveFingerprints(fps);

    // Similarities
    const similarities: Similarity[] = [
      {
        id: 1,
        project_a_id: sampleAId,
        project_b_id: sampleBId,
        project_a_name: projA.name,
        project_b_name: projB.name,
        avg_similarity: 0.82,
        max_similarity: 0.91,
        matching_file_count: 1,
        suspicion_score: 0.88,
        created_at: new Date().toISOString(),
      }
    ];

    await dbService.saveSimilarities(similarities);

    // Telemetry
    await dbService.saveProjectTelemetry({
      id: sampleAId,
      project_id: sampleAId,
      commit_count: 18,
      first_commit_time: new Date(Date.now() - 86400000 * 3).toISOString(),
      last_commit_time: new Date().toISOString(),
      total_lines_added: 1250,
      max_lines_in_single_commit: 150,
      time_span_seconds: 259200,
    });

    await dbService.saveProjectTelemetry({
      id: sampleBId,
      project_id: sampleBId,
      commit_count: 1,
      first_commit_time: new Date().toISOString(),
      last_commit_time: new Date().toISOString(),
      total_lines_added: 650,
      max_lines_in_single_commit: 650,
      time_span_seconds: 0,
    });
  },

  // Export Reports
  async downloadReport(): Promise<void> {
    const similarities = await dbService.getAllSimilarities();
    const csvLines = [
      'project_a_id,project_a_name,project_b_id,project_b_name,avg_similarity,max_similarity,matching_file_count,suspicion_score,created_at',
      ...similarities.map(s => 
        `${s.project_a_id},"${s.project_a_name}",${s.project_b_id},"${s.project_b_name}",${s.avg_similarity},${s.max_similarity},${s.matching_file_count},${s.suspicion_score},"${s.created_at}"`
      )
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code_sentinel_similarity_report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
};
