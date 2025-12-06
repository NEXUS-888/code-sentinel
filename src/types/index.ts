export interface Project {
  id: number;
  name: string;
  uploaded_at: string;
  has_git_telemetry: boolean;
  languages: string[];
  file_count: number;
}

export interface ProjectFile {
  id: number;
  project_id: number;
  path: string;
  language: string;
  raw_content: string;
  normalized_tokens: string;
}

export interface Similarity {
  id: number;
  project_a_id: number;
  project_b_id: number;
  project_a_name: string;
  project_b_name: string;
  avg_similarity: number;
  max_similarity: number;
  matching_file_count: number;
  suspicion_score: number;
  created_at: string;
}

export interface ProjectTelemetry {
  id: number;
  project_id: number;
  commit_count: number;
  first_commit_time: string;
  last_commit_time: string;
  total_lines_added: number;
  max_lines_in_single_commit: number;
  time_span_seconds: number;
}

export interface FileComparison {
  file_a_path: string;
  file_b_path: string;
  similarity: number;
  matching_segments?: MatchingSegment[];
}

export interface MatchingSegment {
  start_a: number;
  end_a: number;
  start_b: number;
  end_b: number;
  content: string;
}

export interface ComparisonResult {
  project_a: Project;
  project_b: Project;
  avg_similarity: number;
  max_similarity: number;
  matching_file_count: number;
  suspicion_score: number;
  file_comparisons: FileComparison[];
}

export interface UploadResponse {
  project_id: number;
  name: string;
  file_count: number;
  languages: string[];
  has_git_telemetry: boolean;
}

export type RiskLevel = 'high' | 'medium' | 'low';

export function getRiskLevel(score: number): RiskLevel {
  if (score >= 0.7) return 'high';
  if (score >= 0.4) return 'medium';
  return 'low';
}

export function getRiskColor(level: RiskLevel): string {
  switch (level) {
    case 'high': return 'text-risk-high';
    case 'medium': return 'text-risk-medium';
    case 'low': return 'text-risk-low';
  }
}

export function getRiskBgColor(level: RiskLevel): string {
  switch (level) {
    case 'high': return 'bg-risk-high/20';
    case 'medium': return 'bg-risk-medium/20';
    case 'low': return 'bg-risk-low/20';
  }
}
