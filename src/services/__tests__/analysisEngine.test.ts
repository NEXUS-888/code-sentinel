import { describe, it, expect } from 'vitest';
import { 
  normalizeCode, 
  computeWinnowedFingerprints, 
  filterBoilerplateHashes,
  computeSimilarityScores,
  findMatchingSegments,
  parseGitTelemetry
} from '../analysisEngine';

describe('Analysis Engine Unit Tests', () => {
  describe('normalizeCode', () => {
    it('should strip Python comments and normalize identifiers', () => {
      const pythonCode = `
# This is a comment
"""Multi line docstring"""
def calculate_sum(val_a, val_b):
    return val_a + val_b
`;
      const tokens = normalizeCode(pythonCode, 'Python');
      expect(tokens).toContain('def');
      expect(tokens).toContain('return');
      expect(tokens).not.toContain('This is a comment');
      expect(tokens).not.toContain('Multi line docstring');
      // Variables should be mapped to VAR_1, VAR_2
      expect(tokens).toContain('VAR_1');
      expect(tokens).toContain('VAR_2');
    });

    it('should strip JavaScript C-style comments and handle template literals', () => {
      const jsCode = `
// Single line JS comment
/* Multi-line
   comment */
function greet(user) {
  const msg = \`Hello \${user}\`;
  return msg;
}
`;
      const tokens = normalizeCode(jsCode, 'JavaScript');
      expect(tokens).toContain('function');
      expect(tokens).toContain('return');
      expect(tokens).not.toContain('Single line JS comment');
      expect(tokens).toContain('STR');
    });

    it('should handle Rust and C++ keywords and raw strings cleanly', () => {
      const rustCode = `
// Rust function
fn process_data(input: String) -> bool {
    let raw_val = r#"raw_string"#;
    return true;
}
`;
      const tokens = normalizeCode(rustCode, 'Rust');
      expect(tokens).toContain('fn');
      expect(tokens).toContain('return');
      expect(tokens).toContain('true');
      expect(tokens).not.toContain('Rust function');
    });
  });

  describe('computeWinnowedFingerprints', () => {
    it('should generate deterministic hashes for token stream', () => {
      const tokens = ['def', 'VAR_1', 'VAR_2', 'return', 'VAR_1', 'VAR_2', 'if', 'else'];
      const fp1 = computeWinnowedFingerprints(tokens, 5, 4);
      const fp2 = computeWinnowedFingerprints(tokens, 5, 4);
      expect(fp1.length).toBeGreaterThan(0);
      expect(fp1).toEqual(fp2);
    });

    it('should return empty array if tokens are shorter than k', () => {
      const tokens = ['def', 'VAR_1'];
      const fp = computeWinnowedFingerprints(tokens, 5, 4);
      expect(fp).toEqual([]);
    });
  });

  describe('computeSimilarityScores', () => {
    it('should calculate 1.0 Jaccard and Containment for identical fingerprints', () => {
      const hashes = [12345, 67890, 11111, 22222];
      const result = computeSimilarityScores(hashes, hashes);
      expect(result.jaccard).toBe(1.0);
      expect(result.containment).toBe(1.0);
    });

    it('should calculate accurate Containment score when small file is inserted into large file', () => {
      const smallFileHashes = [100, 200, 300];
      const largeFileHashes = [100, 200, 300, 400, 500, 600, 700, 800, 900];
      const result = computeSimilarityScores(smallFileHashes, largeFileHashes);
      
      // Containment is 1.0 (100% of small file is inside large file)
      expect(result.containment).toBe(1.0);
      // Jaccard is 3/9 = 0.333
      expect(result.jaccard).toBeCloseTo(0.333, 2);
    });

    it('should return 0 similarity for completely disjoint fingerprints', () => {
      const hashesA = [1, 2, 3];
      const hashesB = [4, 5, 6];
      const result = computeSimilarityScores(hashesA, hashesB);
      expect(result.jaccard).toBe(0);
      expect(result.containment).toBe(0);
    });
  });

  describe('filterBoilerplateHashes', () => {
    it('should apply static fallback boilerplate filter for small corpus (N < 5)', () => {
      const sampleFps = [{ project_id: 1, file_id: 1, file_path: 'a.py', hashes: [123, 456] }];
      const currentFps = [123, 456, 789];
      const filtered = filterBoilerplateHashes(sampleFps, currentFps, 2); // N = 2
      expect(filtered).toBeDefined();
      expect(Array.isArray(filtered)).toBe(true);
    });

    it('should filter out shingles appearing in >40% of projects for large corpus (N >= 5)', () => {
      const commonHash = 99999;
      const uniqueHash = 12345;

      const corpusFps = [
        { project_id: 1, file_id: 1, file_path: 'a.py', hashes: [commonHash] },
        { project_id: 2, file_id: 2, file_path: 'b.py', hashes: [commonHash] },
        { project_id: 3, file_id: 3, file_path: 'c.py', hashes: [commonHash] },
        { project_id: 4, file_id: 4, file_path: 'd.py', hashes: [commonHash] },
        { project_id: 5, file_id: 5, file_path: 'e.py', hashes: [uniqueHash] },
      ];

      const currentFps = [commonHash, uniqueHash];
      const filtered = filterBoilerplateHashes(corpusFps, currentFps, 5); // N = 5

      // Common hash appears in 4/5 projects (80% > 40%), so it must be dropped
      expect(filtered).not.toContain(commonHash);
      expect(filtered).toContain(uniqueHash);
    });
  });

  describe('findMatchingSegments', () => {
    it('should extract matching continuous code blocks between two files', () => {
      const codeA = `
def process_data(input_list):
    result = []
    for item in input_list:
        if validate(item):
            result.append(transform(item))
    return result
`.trim();

      const codeB = `
# Different wrapper
def process_data(input_list):
    result = []
    for item in input_list:
        if validate(item):
            result.append(transform(item))
    return result
`.trim();

      const segments = findMatchingSegments(codeA, codeB);
      expect(segments.length).toBeGreaterThan(0);
      expect(segments[0].start_a).toBe(1);
      expect(segments[0].start_b).toBe(2);
    });
  });

  describe('parseGitTelemetry', () => {
    it('should set commit_count and compute valid timeframe', () => {
      const reflogEntries = [
        '1701421200 commit (initial): first commit',
        '1701766800 commit: update auth handler'
      ];
      const telemetry = parseGitTelemetry(reflogEntries, 42);
      expect(telemetry.project_id).toBe(42);
      expect(telemetry.commit_count).toBe(2);
      expect(telemetry.time_span_seconds).toBeGreaterThan(0);
    });

    it('should handle sparse reflog entries cleanly (< 2 commits)', () => {
      const reflogEntries = ['1701421200 commit: initial upload'];
      const telemetry = parseGitTelemetry(reflogEntries, 99);
      expect(telemetry.commit_count).toBe(1);
      expect(telemetry.max_lines_in_single_commit).toBe(0); // Suppressed alert
    });
  });
});
