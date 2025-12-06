import { 
  Project, 
  ProjectFile, 
  Similarity, 
  ProjectTelemetry, 
  ComparisonResult,
  UploadResponse 
} from '@/types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Mock data for demo purposes when backend is not available
const MOCK_PROJECTS: Project[] = [
  { id: 1, name: "team-alpha-submission", uploaded_at: "2024-12-05T14:30:00Z", has_git_telemetry: true, languages: ["Python", "JavaScript"], file_count: 12 },
  { id: 2, name: "hackathon-project-beta", uploaded_at: "2024-12-05T15:00:00Z", has_git_telemetry: true, languages: ["Python"], file_count: 8 },
  { id: 3, name: "innovation-squad", uploaded_at: "2024-12-05T15:30:00Z", has_git_telemetry: false, languages: ["JavaScript", "TypeScript"], file_count: 15 },
  { id: 4, name: "code-warriors", uploaded_at: "2024-12-05T16:00:00Z", has_git_telemetry: true, languages: ["Java", "Python"], file_count: 20 },
  { id: 5, name: "tech-titans", uploaded_at: "2024-12-05T16:30:00Z", has_git_telemetry: false, languages: ["C++", "Python"], file_count: 10 },
  { id: 6, name: "byte-builders", uploaded_at: "2024-12-05T17:00:00Z", has_git_telemetry: true, languages: ["Python", "JavaScript"], file_count: 14 },
];

const MOCK_SIMILARITIES: Similarity[] = [
  { id: 1, project_a_id: 1, project_b_id: 2, project_a_name: "team-alpha-submission", project_b_name: "hackathon-project-beta", avg_similarity: 0.82, max_similarity: 0.95, matching_file_count: 5, suspicion_score: 0.89, created_at: "2024-12-05T18:00:00Z" },
  { id: 2, project_a_id: 1, project_b_id: 6, project_a_name: "team-alpha-submission", project_b_name: "byte-builders", avg_similarity: 0.45, max_similarity: 0.72, matching_file_count: 3, suspicion_score: 0.58, created_at: "2024-12-05T18:00:00Z" },
  { id: 3, project_a_id: 3, project_b_id: 4, project_a_name: "innovation-squad", project_b_name: "code-warriors", avg_similarity: 0.25, max_similarity: 0.40, matching_file_count: 2, suspicion_score: 0.32, created_at: "2024-12-05T18:00:00Z" },
  { id: 4, project_a_id: 2, project_b_id: 5, project_a_name: "hackathon-project-beta", project_b_name: "tech-titans", avg_similarity: 0.18, max_similarity: 0.28, matching_file_count: 1, suspicion_score: 0.22, created_at: "2024-12-05T18:00:00Z" },
  { id: 5, project_a_id: 4, project_b_id: 6, project_a_name: "code-warriors", project_b_name: "byte-builders", avg_similarity: 0.55, max_similarity: 0.78, matching_file_count: 4, suspicion_score: 0.65, created_at: "2024-12-05T18:00:00Z" },
];

const MOCK_TELEMETRY: Record<number, ProjectTelemetry> = {
  1: { id: 1, project_id: 1, commit_count: 47, first_commit_time: "2024-12-01T09:00:00Z", last_commit_time: "2024-12-05T14:00:00Z", total_lines_added: 2450, max_lines_in_single_commit: 180, time_span_seconds: 363600 },
  2: { id: 2, project_id: 2, commit_count: 3, first_commit_time: "2024-12-05T14:30:00Z", last_commit_time: "2024-12-05T14:45:00Z", total_lines_added: 1800, max_lines_in_single_commit: 1200, time_span_seconds: 900 },
  4: { id: 3, project_id: 4, commit_count: 28, first_commit_time: "2024-12-02T10:00:00Z", last_commit_time: "2024-12-05T15:30:00Z", total_lines_added: 3200, max_lines_in_single_commit: 250, time_span_seconds: 277800 },
  6: { id: 4, project_id: 6, commit_count: 35, first_commit_time: "2024-12-01T08:00:00Z", last_commit_time: "2024-12-05T16:45:00Z", total_lines_added: 2800, max_lines_in_single_commit: 200, time_span_seconds: 377700 },
};

let useMockData = true;

async function fetchWithFallback<T>(url: string, mockData: T): Promise<T> {
  if (useMockData) {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockData;
  }
  
  try {
    const response = await fetch(`${API_BASE}${url}`);
    if (!response.ok) throw new Error('API error');
    return await response.json();
  } catch {
    console.warn('API unavailable, using mock data');
    useMockData = true;
    return mockData;
  }
}

export const api = {
  // Projects
  async getProjects(): Promise<Project[]> {
    return fetchWithFallback('/projects', MOCK_PROJECTS);
  },

  async getProject(id: number): Promise<Project | null> {
    const project = MOCK_PROJECTS.find(p => p.id === id);
    return fetchWithFallback(`/project/${id}`, project || null);
  },

  async getProjectFiles(id: number): Promise<ProjectFile[]> {
    const mockFiles: ProjectFile[] = [
      { id: 1, project_id: id, path: "src/main.py", language: "Python", raw_content: "def main():\n    print('Hello')", normalized_tokens: "def main print hello" },
      { id: 2, project_id: id, path: "src/utils.py", language: "Python", raw_content: "def helper():\n    return True", normalized_tokens: "def helper return true" },
      { id: 3, project_id: id, path: "src/app.js", language: "JavaScript", raw_content: "const app = () => {}", normalized_tokens: "const app arrow function" },
    ];
    return fetchWithFallback(`/project/${id}/files`, mockFiles);
  },

  // Telemetry
  async getProjectTelemetry(id: number): Promise<ProjectTelemetry | null> {
    const telemetry = MOCK_TELEMETRY[id] || null;
    return fetchWithFallback(`/project/${id}/telemetry`, telemetry);
  },

  // Similarities
  async getSimilarities(minScore = 0, limit = 50, offset = 0): Promise<Similarity[]> {
    const filtered = MOCK_SIMILARITIES.filter(s => s.suspicion_score >= minScore)
      .sort((a, b) => b.suspicion_score - a.suspicion_score)
      .slice(offset, offset + limit);
    return fetchWithFallback(`/similarities?min_score=${minScore}&limit=${limit}&offset=${offset}`, filtered);
  },

  async getProjectSimilarities(id: number): Promise<Similarity[]> {
    const similarities = MOCK_SIMILARITIES.filter(
      s => s.project_a_id === id || s.project_b_id === id
    );
    return fetchWithFallback(`/project/${id}/similarities`, similarities);
  },

  async getComparison(projectAId: number, projectBId: number): Promise<ComparisonResult | null> {
    const similarity = MOCK_SIMILARITIES.find(
      s => (s.project_a_id === projectAId && s.project_b_id === projectBId) ||
           (s.project_a_id === projectBId && s.project_b_id === projectAId)
    );
    
    const projectA = MOCK_PROJECTS.find(p => p.id === projectAId);
    const projectB = MOCK_PROJECTS.find(p => p.id === projectBId);
    
    if (!similarity || !projectA || !projectB) return null;

    const mockComparison: ComparisonResult = {
      project_a: projectA,
      project_b: projectB,
      avg_similarity: similarity.avg_similarity,
      max_similarity: similarity.max_similarity,
      matching_file_count: similarity.matching_file_count,
      suspicion_score: similarity.suspicion_score,
      file_comparisons: [
        { 
          file_a_path: "src/main.py", 
          file_b_path: "src/app.py", 
          similarity: 0.95,
          matching_segments: [
            { start_a: 1, end_a: 15, start_b: 1, end_b: 15, content: "def process_data(input_list):\n    result = []\n    for item in input_list:\n        if validate(item):\n            result.append(transform(item))\n    return result" }
          ]
        },
        { file_a_path: "src/utils.py", file_b_path: "src/helpers.py", similarity: 0.78 },
        { file_a_path: "src/config.py", file_b_path: "src/settings.py", similarity: 0.65 },
      ],
    };

    return fetchWithFallback(`/compare/${projectAId}/${projectBId}`, mockComparison);
  },

  // Upload
  async uploadProject(name: string, file: File): Promise<UploadResponse> {
    if (useMockData) {
      await new Promise(resolve => setTimeout(resolve, 1500));
      const newId = MOCK_PROJECTS.length + 1;
      const newProject: Project = {
        id: newId,
        name,
        uploaded_at: new Date().toISOString(),
        has_git_telemetry: Math.random() > 0.5,
        languages: ["Python", "JavaScript"],
        file_count: Math.floor(Math.random() * 20) + 5,
      };
      MOCK_PROJECTS.push(newProject);
      return {
        project_id: newId,
        name,
        file_count: newProject.file_count,
        languages: newProject.languages,
        has_git_telemetry: newProject.has_git_telemetry,
      };
    }

    const formData = new FormData();
    formData.append('project_name', name);
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) throw new Error('Upload failed');
    return await response.json();
  },

  // Reports
  getReportUrl(): string {
    return `${API_BASE}/reports/similarities.csv`;
  },

  async downloadReport(): Promise<void> {
    if (useMockData) {
      const csv = [
        'project_a_id,project_a_name,project_b_id,project_b_name,avg_similarity,max_similarity,matching_file_count,suspicion_score',
        ...MOCK_SIMILARITIES.map(s => 
          `${s.project_a_id},${s.project_a_name},${s.project_b_id},${s.project_b_name},${s.avg_similarity},${s.max_similarity},${s.matching_file_count},${s.suspicion_score}`
        )
      ].join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'similarities_report.csv';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    window.open(this.getReportUrl(), '_blank');
  },
};
