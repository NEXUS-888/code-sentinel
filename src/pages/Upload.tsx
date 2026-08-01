import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload as UploadIcon, FileArchive, Check, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '@/services/api';
import { UploadResponse } from '@/types';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export default function Upload() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [projectName, setProjectName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [statusStep, setStatusStep] = useState<string>('');
  const [uploadResult, setUploadResult] = useState<UploadResponse | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.name.endsWith('.zip')) {
      setFile(droppedFile);
      if (!projectName) {
        setProjectName(droppedFile.name.replace('.zip', ''));
      }
    } else {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a ZIP archive (.zip)',
        variant: 'destructive',
      });
    }
  }, [projectName, toast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (!projectName) {
        setProjectName(selectedFile.name.replace('.zip', ''));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !projectName) return;

    setIsUploading(true);
    setStatusStep('Extracting source code files from ZIP...');

    try {
      setTimeout(() => setStatusStep('Normalizing code & computing winnowed fingerprints...'), 400);
      setTimeout(() => setStatusStep('Running cross-project similarity matrix...'), 800);

      const result = await api.uploadProject(projectName, file);
      setUploadResult(result);

      toast({
        title: 'Analysis Complete',
        description: `Project "${result.name}" analyzed successfully with ${result.file_count} files.`,
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Upload failed. Make sure the ZIP contains source code files.';
      toast({
        title: 'Analysis Error',
        description: msg,
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
      setStatusStep('');
    }
  };

  const resetForm = () => {
    setProjectName('');
    setFile(null);
    setUploadResult(null);
  };

  if (uploadResult) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Upload Complete"
          description="Your project has been processed and analyzed against the codebase matrix"
          icon={Check}
        />

        <div className="mx-auto max-w-lg">
          <div className="rounded-xl border border-success/30 bg-success/5 p-8 text-center card-gradient">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <Check className="h-8 w-8 text-success" />
            </div>
            <h3 className="text-xl font-bold text-foreground">{uploadResult.name}</h3>
            
            <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
              <div className="rounded-lg bg-secondary px-3 py-1.5">
                <span className="text-muted-foreground">Extracted Files: </span>
                <span className="font-medium text-foreground">{uploadResult.file_count}</span>
              </div>
              <div className="rounded-lg bg-secondary px-3 py-1.5">
                <span className="text-muted-foreground">Languages: </span>
                <span className="font-medium text-foreground">{uploadResult.languages.join(', ') || 'General Code'}</span>
              </div>
              <div className="rounded-lg bg-secondary px-3 py-1.5">
                <span className="text-muted-foreground">Git Telemetry: </span>
                <span className="font-medium text-foreground">{uploadResult.has_git_telemetry ? 'Present' : 'Not Found'}</span>
              </div>
            </div>

            <div className="mt-8 flex justify-center gap-4">
              <Button onClick={() => navigate(`/project/${uploadResult.project_id}`)}>
                View Project Details
              </Button>
              <Button variant="outline" onClick={resetForm}>
                Upload Another
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Project Archive"
        description="Upload a ZIP archive containing source code for Winnowing fingerprint analysis"
        icon={UploadIcon}
      />

      <div className="mx-auto max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Project Name */}
          <div className="space-y-2">
            <Label htmlFor="projectName">Project Name</Label>
            <Input
              id="projectName"
              placeholder="Enter submission name (e.g., team-alpha-submission)"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              disabled={isUploading}
            />
          </div>

          {/* File Drop Zone */}
          <div className="space-y-2">
            <Label>Project ZIP Archive</Label>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                'relative rounded-xl border-2 border-dashed p-12 text-center transition-all',
                isDragging && 'border-primary bg-primary/5',
                file && 'border-success bg-success/5',
                !isDragging && !file && 'border-border hover:border-muted-foreground'
              )}
            >
              <input
                type="file"
                accept=".zip"
                onChange={handleFileChange}
                className="absolute inset-0 cursor-pointer opacity-0"
                disabled={isUploading}
              />
              
              {file ? (
                <div className="space-y-2">
                  <FileArchive className="mx-auto h-12 w-12 text-success" />
                  <p className="font-medium text-foreground">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <UploadIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                  <p className="text-foreground">
                    <span className="font-medium text-primary">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-sm text-muted-foreground">ZIP files containing Python, JS/TS, Java, C++, C#, Go, Rust, PHP code</p>
                </div>
              )}
            </div>
          </div>

          {/* Engine Info Box */}
          <div className="rounded-lg border border-border bg-card p-4 card-gradient">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 flex-shrink-0 text-primary" />
              <div className="text-sm">
                <p className="font-medium text-foreground">In-Browser Analysis Pipeline</p>
                <ul className="mt-2 space-y-1 text-muted-foreground">
                  <li>• Source code extracted directly in-browser using JSZip</li>
                  <li>• Language-aware token normalization (strips comments & string literals)</li>
                  <li>• K-shingling ($k=5$) & Winnowing ($w=4$) minimum hash fingerprinting</li>
                  <li>• Dual Jaccard & Containment score matrix generated against existing database</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Status Message */}
          {isUploading && (
            <div className="flex items-center justify-center gap-2 text-sm text-primary animate-pulse">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{statusStep}</span>
            </div>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={!file || !projectName || isUploading}
          >
            {isUploading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Analyzing Submission...
              </>
            ) : (
              <>
                <UploadIcon className="mr-2 h-5 w-5" />
                Upload & Analyze
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
