import { describe, it, expect, beforeEach } from 'vitest';
import { api } from '../api';
import { dbService } from '../storage';
import JSZip from 'jszip';

describe('API Service Integration Tests', () => {
  beforeEach(async () => {
    await dbService.clearAllData();
  });

  it('should seed benchmark dataset on loadBenchmarkData call', async () => {
    await api.loadBenchmarkData();
    const projects = await api.getProjects();
    expect(projects.length).toBeGreaterThan(0);
    const projNames = projects.map(p => p.name);
    expect(projNames).toContain('team-alpha-auth-service');
  });

  it('should process uploaded ZIP file and compute cross-project similarity matrix', async () => {
    // Seed database first
    await api.loadBenchmarkData();
    const initialProjects = await api.getProjects();

    // Create synthetic in-memory ZIP archive
    const zip = new JSZip();
    zip.file('auth_check.py', `
import hashlib

def hash_password(password: str, salt: str = "default_salt") -> str:
    salted = (password + salt).encode('utf-8')
    return hashlib.sha256(salted).hexdigest()

def verify_user(username, secret_pass):
    print("Verifying user authentication...")
    hashed = hash_password(secret_pass)
    if username == "admin" and len(hashed) > 10:
        return True
    return False
`);

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const zipFile = new File([zipBlob], 'new_submission.zip', { type: 'application/zip' });

    const result = await api.uploadProject('new_submission', zipFile);
    expect(result.name).toBe('new_submission');
    expect(result.file_count).toBe(1);

    const updatedProjects = await api.getProjects();
    expect(updatedProjects.length).toBe(initialProjects.length + 1);

    // Cross-project similarity matrix should have been populated
    const similarities = await api.getSimilarities();
    expect(similarities.length).toBeGreaterThan(0);
  });
});
