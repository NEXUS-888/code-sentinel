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
        description: 'Please upload a ZIP file',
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
    try {
      const result = await api.uploadProject(projectName, file);
      setUploadResult(result);
      toast({
        title: 'Upload successful',
        description: `Project "${result.name}" has been uploaded and analyzed.`,
      });
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: 'There was an error uploading your project. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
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
          description="Your project has been analyzed successfully"
          icon={Check}
        />

        <div className="mx-auto max-w-lg">
          <div className="rounded-xl border border-success/30 bg-success/5 p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <Check className="h-8 w-8 text-success" />
            </div>
            <h3 className="text-xl font-bold text-foreground">{uploadResult.name}</h3>
            <div className="mt-4 flex justify-center gap-4 text-sm">
              <div className="rounded-lg bg-secondary px-3 py-1">
                <span className="text-muted-foreground">Files: </span>
                <span className="font-medium text-foreground">{uploadResult.file_count}</span>
              </div>
              <div className="rounded-lg bg-secondary px-3 py-1">
                <span className="text-muted-foreground">Languages: </span>
                <span className="font-medium text-foreground">{uploadResult.languages.join(', ')}</span>
              </div>
              <div className="rounded-lg bg-secondary px-3 py-1">
                <span className="text-muted-foreground">Git: </span>
                <span className="font-medium text-foreground">{uploadResult.has_git_telemetry ? 'Yes' : 'No'}</span>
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
        title="Upload Project"
        description="Submit a hackathon project for plagiarism analysis"
        icon={UploadIcon}
      />

      <div className="mx-auto max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Project Name */}
          <div className="space-y-2">
            <Label htmlFor="projectName">Project Name</Label>
            <Input
              id="projectName"
              placeholder="Enter project name (e.g., team-awesome-submission)"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              disabled={isUploading}
            />
          </div>

          {/* File Drop Zone */}
          <div className="space-y-2">
            <Label>Project ZIP File</Label>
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
                  <p className="text-sm text-muted-foreground">ZIP files only (max 100MB)</p>
                </div>
              )}
            </div>
          </div>

          {/* Info Box */}
          <div className="rounded-lg border border-border bg-card p-4 card-gradient">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 flex-shrink-0 text-primary" />
              <div className="text-sm">
                <p className="font-medium text-foreground">What happens after upload?</p>
                <ul className="mt-2 space-y-1 text-muted-foreground">
                  <li>• Source files are extracted and analyzed</li>
                  <li>• Code is normalized for comparison</li>
                  <li>• Git telemetry is extracted (if .git folder exists)</li>
                  <li>• Similarity analysis runs against all other projects</li>
                </ul>
              </div>
            </div>
          </div>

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
                Analyzing Project...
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
