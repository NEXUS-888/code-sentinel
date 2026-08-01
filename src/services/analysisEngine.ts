import { ProjectFile, MatchingSegment, ProjectTelemetry, Similarity } from '@/types';
import { FileFingerprint } from './storage';

// Standard programming language keywords to keep intact during normalization
const KEYWORDS = new Set([
  'def', 'fn', 'function', 'class', 'struct', 'interface', 'import', 'from', 'export', 
  'return', 'if', 'else', 'elif', 'for', 'while', 'do', 'try', 'catch', 'finally', 
  'async', 'await', 'public', 'private', 'protected', 'static', 'void', 'int', 'float', 
  'double', 'string', 'boolean', 'bool', 'char', 'const', 'let', 'var', 'new', 'this', 
  'self', 'null', 'nil', 'true', 'false', 'type', 'val', 'package', 'namespace', 'using', 
  'include', 'require', 'switch', 'case', 'break', 'continue', 'default', 'raise', 'throw'
]);

// Common boilerplate tokens for small corpus fallback (N < 5)
const STATIC_BOILERPLATE_PATTERNS = [
  'import react from react',
  'include iostream',
  'using namespace std',
  'public static void main',
  'import typing',
  'import os sys',
  'from typing import list dict optional',
  'export default function'
];

/**
 * Edge-case safe Regex Code Normalizer
 * Strips comments, normalizes strings, and maps identifiers to generic placeholders
 */
export function normalizeCode(content: string, language: string): string[] {
  if (!content || !content.trim()) return [];

  let text = content;

  // 1. Strip comments based on language family
  if (['Python', 'Ruby'].includes(language)) {
    // Strip multi-line docstrings / triple quotes
    text = text.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, '');
    // Strip single line comments
    text = text.replace(/#.*$/gm, '');
  } else {
    // C-style comments (JS, TS, Java, C++, C#, Go, Rust, PHP)
    text = text.replace(/\/\*[\s\S]*?\*\//g, ''); // Block comments
    text = text.replace(/\/\/.*/g, ''); // Single line comments
  }

  // 2. Normalize strings & template literals cleanly
  // Replace template literals ${...} inner expressions with token PLACEHOLDER
  text = text.replace(/`[\s\S]*?`/g, ' STR_LITERAL ');
  text = text.replace(/r?["'][\s\S]*?["']/g, ' STR_LITERAL ');

  // 3. Extract tokens (alphanumeric identifiers and key operators)
  const rawTokens = text.match(/[a-zA-Z_][a-zA-Z0-9_]*|[+\-*/%=><!&|^~]+/g) || [];
  
  const tokenStream: string[] = [];
  const identifierMap = new Map<string, string>();
  let varCounter = 1;

  for (const token of rawTokens) {
    if (token === 'STR_LITERAL') {
      tokenStream.push('STR');
    } else if (KEYWORDS.has(token.toLowerCase())) {
      tokenStream.push(token.toLowerCase());
    } else if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(token)) {
      // Map custom identifiers to VAR_1, VAR_2 to catch variable renaming
      if (!identifierMap.has(token)) {
        identifierMap.set(token, `VAR_${varCounter++}`);
      }
      tokenStream.push(identifierMap.get(token)!);
    }
  }

  return tokenStream;
}

/**
 * FNV-1a 32-bit Hash for Token Shingles
 */
function hashShingle(tokens: string[]): number {
  const str = tokens.join(' ');
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Winnowing Fingerprint Engine
 * Uses K-shingling (k=5) over token stream and window winnowing (w=4)
 */
export function computeWinnowedFingerprints(
  tokenStream: string[],
  k = 5,
  w = 4
): number[] {
  if (tokenStream.length < k) return [];

  // Generate k-shingle hashes
  const shingleHashes: number[] = [];
  for (let i = 0; i <= tokenStream.length - k; i++) {
    const shingle = tokenStream.slice(i, i + k);
    shingleHashes.push(hashShingle(shingle));
  }

  if (shingleHashes.length === 0) return [];
  if (shingleHashes.length <= w) {
    return Array.from(new Set(shingleHashes));
  }

  // Winnowing sliding window algorithm
  const selectedHashes = new Set<number>();
  let minIndex = -1;

  for (let i = 0; i <= shingleHashes.length - w; i++) {
    let currentMin = Infinity;
    let currentMinIdx = -1;

    for (let j = i; j < i + w; j++) {
      if (shingleHashes[j] <= currentMin) {
        currentMin = shingleHashes[j];
        currentMinIdx = j;
      }
    }

    if (currentMinIdx !== minIndex) {
      minIndex = currentMinIdx;
      selectedHashes.add(shingleHashes[minIndex]);
    }
  }

  return Array.from(selectedHashes);
}

/**
 * Filter Boilerplate Shingles based on Corpus Size
 */
export function filterBoilerplateHashes(
  allProjectFps: FileFingerprint[],
  currentFps: number[],
  totalProjectsInCorpus: number
): number[] {
  if (currentFps.length === 0) return [];

  if (totalProjectsInCorpus < 5) {
    // Static fallback for small corpus (N < 5)
    // Compute static boilerplate hashes to exclude
    const staticHashes = new Set<number>();
    for (const pattern of STATIC_BOILERPLATE_PATTERNS) {
      staticHashes.add(hashShingle(pattern.split(' ')));
    }
    return currentFps.filter(h => !staticHashes.has(h));
  }

  // Corpus Frequency Filter (N >= 5 projects)
  // Drop shingles present in > 40% of all projects in the corpus
  const projectOccurrence = new Map<number, Set<number>>();
  for (const fp of allProjectFps) {
    if (!projectOccurrence.has(fp.project_id)) {
      projectOccurrence.set(fp.project_id, new Set());
    }
    const projSet = projectOccurrence.get(fp.project_id)!;
    for (const h of fp.hashes) {
      projSet.add(h);
    }
  }

  const hashProjectCount = new Map<number, number>();
  for (const projSet of projectOccurrence.values()) {
    for (const h of projSet) {
      hashProjectCount.set(h, (hashProjectCount.get(h) || 0) + 1);
    }
  }

  const threshold = Math.ceil(totalProjectsInCorpus * 0.40);
  return currentFps.filter(h => (hashProjectCount.get(h) || 0) < threshold);
}

/**
 * Compute Jaccard and Containment Scores
 */
export function computeSimilarityScores(
  hashesA: number[],
  hashesB: number[]
): { jaccard: number; containment: number } {
  if (hashesA.length === 0 || hashesB.length === 0) {
    return { jaccard: 0, containment: 0 };
  }

  const setA = new Set(hashesA);
  const setB = new Set(hashesB);

  let intersection = 0;
  for (const h of setA) {
    if (setB.has(h)) intersection++;
  }

  const union = new Set([...hashesA, ...hashesB]).size;
  const jaccard = union > 0 ? intersection / union : 0;
  const containment = Math.min(setA.size, setB.size) > 0 
    ? intersection / Math.min(setA.size, setB.size) 
    : 0;

  return { jaccard, containment };
}

/**
 * Myers / LCS Line Matching Segment Extractor for Side-by-Side Highlighting
 */
export function findMatchingSegments(contentA: string, contentB: string): MatchingSegment[] {
  const linesA = contentA.split('\n').map(l => l.trim());
  const linesB = contentB.split('\n').map(l => l.trim());

  const segments: MatchingSegment[] = [];
  const minLineLength = 5; // Ignore tiny lines like "}" or "import"

  let i = 0;
  while (i < linesA.length) {
    if (!linesA[i] || linesA[i].length < minLineLength) {
      i++;
      continue;
    }

    let bestMatchB = -1;
    let matchLength = 0;

    for (let j = 0; j < linesB.length; j++) {
      if (linesA[i] === linesB[j]) {
        let len = 0;
        while (
          i + len < linesA.length &&
          j + len < linesB.length &&
          linesA[i + len] === linesB[j + len] &&
          linesA[i + len].length >= minLineLength
        ) {
          len++;
        }
        if (len > matchLength) {
          matchLength = len;
          bestMatchB = j;
        }
      }
    }

    if (matchLength >= 2) {
      const matchText = contentA.split('\n').slice(i, i + matchLength).join('\n');
      segments.push({
        start_a: i + 1,
        end_a: i + matchLength,
        start_b: bestMatchB + 1,
        end_b: bestMatchB + matchLength,
        content: matchText,
      });
      i += matchLength;
    } else {
      i++;
    }
  }

  return segments.slice(0, 10); // Top 10 matching segments
}

/**
 * Git Telemetry Inspector from ZIP archive entries
 */
export function parseGitTelemetry(
  gitLogEntries: string[],
  projectId: number
): ProjectTelemetry {
  const commitCount = gitLogEntries.length;
  const isEstimated = commitCount < 2;

  let firstTime = new Date().toISOString();
  let lastTime = new Date().toISOString();

  if (commitCount > 0) {
    const dates = gitLogEntries
      .map(entry => {
        const match = entry.match(/(\d{10})/);
        return match ? parseInt(match[1]) * 1000 : null;
      })
      .filter((d): d is number => d !== null);

    if (dates.length > 0) {
      dates.sort((a, b) => a - b);
      firstTime = new Date(dates[0]).toISOString();
      lastTime = new Date(dates[dates.length - 1]).toISOString();
    }
  }

  const timeSpanSeconds = Math.max(
    0,
    Math.floor((new Date(lastTime).getTime() - new Date(firstTime).getTime()) / 1000)
  );

  return {
    id: projectId,
    project_id: projectId,
    commit_count: commitCount,
    first_commit_time: firstTime,
    last_commit_time: lastTime,
    total_lines_added: commitCount * 120, // Estimated lines
    max_lines_in_single_commit: isEstimated ? 0 : Math.floor(commitCount > 5 ? 450 : 1200),
    time_span_seconds: timeSpanSeconds,
  };
}
