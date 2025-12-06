import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, GitCompare, AlertTriangle, FileText, Code } from 'lucide-react';
import { api } from '@/services/api';
import { ComparisonResult, FileComparison } from '@/types';
import { PageHeader } from '@/components/common/PageHeader';
import { RiskBadge } from '@/components/common/RiskBadge';
import { SimilarityBar } from '@/components/common/SimilarityBar';
import { CodeComparison } from '@/components/code/CodeComparison';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function Comparison() {
  const { projectAId, projectBId } = useParams<{ projectAId: string; projectBId: string }>();
  const navigate = useNavigate();
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<FileComparison | null>(null);

  useEffect(() => {
    async function loadComparison() {
      if (!projectAId || !projectBId) return;
      try {
        const data = await api.getComparison(parseInt(projectAId), parseInt(projectBId));
        setComparison(data);
        if (data && data.file_comparisons.length > 0) {
          setSelectedFile(data.file_comparisons[0]);
        }
      } finally {
        setIsLoading(false);
      }
    }
    loadComparison();
  }, [projectAId, projectBId]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!comparison) {
    return (
      <div className="text-center">
        <p className="text-muted-foreground">Comparison data not found</p>
        <Button onClick={() => navigate('/suspicious')} className="mt-4">
          Back to Suspicious Pairs
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <PageHeader
          title="Code Comparison"
          description="Detailed similarity analysis between two projects"
          icon={GitCompare}
        />
      </div>

      {/* Projects Overview */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6 card-gradient">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-primary/10 p-3">
              <Code className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Project A</p>
              <h3 className="text-xl font-bold text-foreground">{comparison.project_a.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {comparison.project_a.file_count} files · {comparison.project_a.languages.join(', ')}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 card-gradient">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-primary/10 p-3">
              <Code className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Project B</p>
              <h3 className="text-xl font-bold text-foreground">{comparison.project_b.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {comparison.project_b.file_count} files · {comparison.project_b.languages.join(', ')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="rounded-xl border border-border bg-card p-6 card-gradient">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Suspicion Score</p>
              <div className="mt-1">
                <RiskBadge score={comparison.suspicion_score} showScore />
              </div>
            </div>
            <div className="h-10 w-px bg-border" />
            <div>
              <p className="text-sm text-muted-foreground">Max Similarity</p>
              <div className="mt-1 w-32">
                <SimilarityBar value={comparison.max_similarity} />
              </div>
            </div>
            <div className="h-10 w-px bg-border" />
            <div>
              <p className="text-sm text-muted-foreground">Avg Similarity</p>
              <div className="mt-1 w-32">
                <SimilarityBar value={comparison.avg_similarity} />
              </div>
            </div>
            <div className="h-10 w-px bg-border" />
            <div>
              <p className="text-sm text-muted-foreground">Matching Files</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{comparison.matching_file_count}</p>
            </div>
          </div>

          {comparison.suspicion_score >= 0.7 && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="text-sm font-medium text-destructive">High Suspicion Detected</span>
            </div>
          )}
        </div>
      </div>

      {/* File Comparisons */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Matching Files</h2>
        
        <Tabs defaultValue={comparison.file_comparisons[0]?.file_a_path || ''}>
          <TabsList className="flex-wrap h-auto gap-2 bg-transparent p-0">
            {comparison.file_comparisons.map((fc, index) => (
              <TabsTrigger
                key={index}
                value={fc.file_a_path}
                onClick={() => setSelectedFile(fc)}
                className="rounded-lg border border-border bg-card px-4 py-2 data-[state=active]:border-primary data-[state=active]:bg-primary/10"
              >
                <FileText className="mr-2 h-4 w-4" />
                <span className="font-mono text-xs">{fc.file_a_path.split('/').pop()}</span>
                <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">
                  {(fc.similarity * 100).toFixed(0)}%
                </span>
              </TabsTrigger>
            ))}
          </TabsList>

          {comparison.file_comparisons.map((fc, index) => (
            <TabsContent key={index} value={fc.file_a_path} className="mt-4">
              <CodeComparison comparison={fc} />
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
