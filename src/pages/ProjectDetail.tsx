import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FolderOpen, 
  ArrowLeft, 
  GitBranch, 
  Clock, 
  Code, 
  FileText,
  GitCommit,
  Timer,
  Plus
} from 'lucide-react';
import { api } from '@/services/api';
import { Project, ProjectTelemetry, Similarity } from '@/types';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { DataTable } from '@/components/common/DataTable';
import { RiskBadge } from '@/components/common/RiskBadge';
import { SimilarityBar } from '@/components/common/SimilarityBar';
import { LanguageBadges } from '@/components/common/LanguageBadges';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format, formatDistanceStrict } from 'date-fns';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [telemetry, setTelemetry] = useState<ProjectTelemetry | null>(null);
  const [similarities, setSimilarities] = useState<Similarity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      try {
        const [projectData, telemetryData, similaritiesData] = await Promise.all([
          api.getProject(parseInt(id)),
          api.getProjectTelemetry(parseInt(id)),
          api.getProjectSimilarities(parseInt(id))
        ]);
        setProject(projectData);
        setTelemetry(telemetryData);
        setSimilarities(similaritiesData.sort((a, b) => b.suspicion_score - a.suspicion_score).slice(0, 10));
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center">
        <p className="text-muted-foreground">Project not found</p>
        <Button onClick={() => navigate('/projects')} className="mt-4">
          Back to Projects
        </Button>
      </div>
    );
  }

  const formatTimeSpan = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days} days, ${hours % 24} hours`;
    return `${hours} hours`;
  };

  const similarityColumns = [
    {
      key: 'other_project',
      header: 'Compared With',
      render: (item: Similarity) => {
        const otherName = item.project_a_id === parseInt(id!) 
          ? item.project_b_name 
          : item.project_a_name;
        return <span className="font-medium text-foreground">{otherName}</span>;
      },
    },
    {
      key: 'avg_similarity',
      header: 'Avg Similarity',
      render: (item: Similarity) => (
        <div className="w-24">
          <SimilarityBar value={item.avg_similarity} size="sm" />
        </div>
      ),
    },
    {
      key: 'max_similarity',
      header: 'Max Similarity',
      render: (item: Similarity) => (
        <div className="w-24">
          <SimilarityBar value={item.max_similarity} size="sm" />
        </div>
      ),
    },
    {
      key: 'matching_file_count',
      header: 'Matching Files',
      render: (item: Similarity) => (
        <span className="font-mono text-sm">{item.matching_file_count}</span>
      ),
    },
    {
      key: 'suspicion_score',
      header: 'Risk',
      render: (item: Similarity) => <RiskBadge score={item.suspicion_score} />,
    },
    {
      key: 'actions',
      header: '',
      render: (item: Similarity) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/compare/${item.project_a_id}/${item.project_b_id}`);
          }}
        >
          Compare
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/projects')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <PageHeader
          title={project.name}
          description={`Uploaded ${format(new Date(project.uploaded_at), 'MMMM d, yyyy at HH:mm')}`}
          icon={FolderOpen}
        />
      </div>

      {/* Project Info */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Files"
          value={project.file_count}
          subtitle="Analyzed source files"
          icon={FileText}
        />
        <StatCard
          title="Languages"
          value={project.languages.length}
          subtitle={project.languages.join(', ')}
          icon={Code}
        />
        <StatCard
          title="Git Telemetry"
          value={project.has_git_telemetry ? 'Available' : 'N/A'}
          subtitle={project.has_git_telemetry ? 'Commit data analyzed' : 'No git data found'}
          icon={GitBranch}
          variant={project.has_git_telemetry ? 'primary' : 'default'}
        />
        <StatCard
          title="Similar Projects"
          value={similarities.length}
          subtitle="Projects with matches"
          icon={Plus}
        />
      </div>

      {/* Telemetry Section */}
      {telemetry && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Git Telemetry Analysis</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-4 card-gradient">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <GitCommit className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Commits</p>
                  <p className="text-2xl font-bold text-foreground">{telemetry.commit_count}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 card-gradient">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Code className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Lines Added</p>
                  <p className="text-2xl font-bold text-foreground">{telemetry.total_lines_added.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 card-gradient">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Timer className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Development Time</p>
                  <p className="text-2xl font-bold text-foreground">{formatTimeSpan(telemetry.time_span_seconds)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 card-gradient">
            <h3 className="mb-4 font-medium text-foreground">Timeline</h3>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">First commit:</span>
                <span className="text-foreground">{format(new Date(telemetry.first_commit_time), 'MMM d, yyyy HH:mm')}</span>
              </div>
              <div className="h-4 w-px bg-border" />
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Last commit:</span>
                <span className="text-foreground">{format(new Date(telemetry.last_commit_time), 'MMM d, yyyy HH:mm')}</span>
              </div>
            </div>
            
            {telemetry.max_lines_in_single_commit > 500 && (
              <div className="mt-4 rounded-lg border border-warning/30 bg-warning/5 p-3">
                <p className="text-sm text-warning">
                  ⚠️ Large single commit detected: {telemetry.max_lines_in_single_commit.toLocaleString()} lines
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Similar Projects */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Similar Projects</h2>
            <p className="text-sm text-muted-foreground">Projects with code similarity matches</p>
          </div>
        </div>
        
        <DataTable
          columns={similarityColumns}
          data={similarities}
          onRowClick={(item) => navigate(`/compare/${item.project_a_id}/${item.project_b_id}`)}
          emptyMessage="No similar projects detected"
        />
      </div>
    </div>
  );
}
