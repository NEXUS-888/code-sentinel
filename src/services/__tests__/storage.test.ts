import { describe, it, expect, beforeEach } from 'vitest';
import { dbService } from '../storage';
import { Project, ProjectFile, ProjectTelemetry, Similarity } from '@/types';

describe('IndexedDB Storage Service Tests', () => {
  beforeEach(async () => {
    await dbService.clearAllData();
  });

  it('should save and retrieve projects from IndexedDB', async () => {
    const proj: Project = {
      id: 201,
      name: 'test-project-alpha',
      uploaded_at: new Date().toISOString(),
      has_git_telemetry: true,
      languages: ['Python', 'TypeScript'],
      file_count: 5,
    };

    await dbService.saveProject(proj);
    const retrieved = await dbService.getProject(201);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.name).toBe('test-project-alpha');
    expect(retrieved?.languages).toEqual(['Python', 'TypeScript']);

    const allProjects = await dbService.getAllProjects();
    expect(allProjects.length).toBe(1);
  });

  it('should save and retrieve project source files', async () => {
    const files: ProjectFile[] = [
      { id: 10, project_id: 201, path: 'src/index.ts', language: 'TypeScript', raw_content: 'console.log("hi")', normalized_tokens: 'console log hi' },
      { id: 11, project_id: 201, path: 'src/utils.ts', language: 'TypeScript', raw_content: 'export const x = 1;', normalized_tokens: 'export const x 1' },
    ];

    await dbService.saveProjectFiles(files);
    const retrievedFiles = await dbService.getProjectFiles(201);
    expect(retrievedFiles.length).toBe(2);
    expect(retrievedFiles[0].path).toBe('src/index.ts');
  });

  it('should save and retrieve project telemetry data', async () => {
    const telemetry: ProjectTelemetry = {
      id: 201,
      project_id: 201,
      commit_count: 14,
      first_commit_time: new Date().toISOString(),
      last_commit_time: new Date().toISOString(),
      total_lines_added: 850,
      max_lines_in_single_commit: 120,
      time_span_seconds: 86400,
    };

    await dbService.saveProjectTelemetry(telemetry);
    const retrieved = await dbService.getProjectTelemetry(201);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.commit_count).toBe(14);
  });

  it('should save and retrieve similarity matrix records', async () => {
    const sim: Similarity = {
      id: 501,
      project_a_id: 201,
      project_b_id: 202,
      project_a_name: 'alpha',
      project_b_name: 'beta',
      avg_similarity: 0.75,
      max_similarity: 0.92,
      matching_file_count: 3,
      suspicion_score: 0.84,
      created_at: new Date().toISOString(),
    };

    await dbService.saveSimilarities([sim]);
    const allSims = await dbService.getAllSimilarities();
    expect(allSims.length).toBe(1);
    expect(allSims[0].suspicion_score).toBe(0.84);
  });

  it('should clear all data on clearAllData call', async () => {
    const proj: Project = {
      id: 301,
      name: 'to-be-deleted',
      uploaded_at: new Date().toISOString(),
      has_git_telemetry: false,
      languages: ['Python'],
      file_count: 1,
    };

    await dbService.saveProject(proj);
    expect((await dbService.getAllProjects()).length).toBe(1);

    await dbService.clearAllData();
    expect((await dbService.getAllProjects()).length).toBe(0);
  });
});
