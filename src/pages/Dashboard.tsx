import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderOpen, 
  AlertTriangle, 
  GitCompare,
  TrendingUp,
  Shield,
  RotateCcw,
  Trash2
} from 'lucide-react';
import { api } from '@/services/api';
import { Project, Similarity } from '@/types';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { DataTable } from '@/components/common/DataTable';
import { RiskBadge } from '@/components/common/RiskBadge';
import { SimilarityBar } from '@/components/common/SimilarityBar';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export default function Dashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [similarities, setSimilarities] = useState<Similarity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [projectsData, similaritiesData] = await Promise.all([
        api.getProjects(),
        api.getSimilarities(0, 5)
      ]);
      setProjects(projectsData);
      setSimilarities(similaritiesData);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleResetBenchmark = async () => {
    await api.loadBenchmarkData();
    toast({
      title: 'Benchmark Dataset Loaded',
      description: 'Loaded sample project submissions and similarity pairs.',
    });
    await loadData();
  };

  const handleClearData = async () => {
    await api.clearAllData();
    toast({
      title: 'Database Cleared',
      description: 'All project data and similarity matrices have been reset.',
    });
    await loadData();
  };

  const highRiskCount = similarities.filter(s => s.suspicion_score >= 0.7).length;
  const mediumRiskCount = similarities.filter(s => s.suspicion_score >= 0.4 && s.suspicion_score < 0.7).length;
  const avgScore = similarities.length > 0 
    ? (similarities.reduce((acc, s) => acc + s.suspicion_score, 0) / similarities.length)
    : 0;

  const suspiciousColumns = [
    {
      key: 'projects',
      header: 'Project Pair',
      render: (item: Similarity) => (
        <div className="space-y-1">
          <div className="font-medium text-foreground">{item.project_a_name}</div>
          <div className="text-sm text-muted-foreground">vs {item.project_b_name}</div>
        </div>
      ),
    },
    {
      key: 'max_similarity',
      header: 'Max Similarity',
      render: (item: Similarity) => (
        <div className="w-32">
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
      header: 'Risk Level',
      render: (item: Similarity) => <RiskBadge score={item.suspicion_score} />,
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Overview of code submission similarity & integrity analysis"
        icon={LayoutDashboard}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleResetBenchmark}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Load Benchmark Data
            </Button>
            <Button variant="destructive" onClick={handleClearData}>
              <Trash2 className="mr-2 h-4 w-4" />
              Clear All
            </Button>
            <Button onClick={() => navigate('/upload')}>
              Upload New Project
            </Button>
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Projects"
          value={projects.length}
          subtitle="Analyzed submissions"
          icon={FolderOpen}
        />
        <StatCard
          title="High Risk Pairs"
          value={highRiskCount}
          subtitle="Score ≥ 70%"
          icon={AlertTriangle}
          variant="danger"
        />
        <StatCard
          title="Medium Risk Pairs"
          value={mediumRiskCount}
          subtitle="Score 40-70%"
          icon={Shield}
          variant="warning"
        />
        <StatCard
          title="Avg. Suspicion Score"
          value={`${(avgScore * 100).toFixed(1)}%`}
          subtitle="Across all pairs"
          icon={TrendingUp}
          variant="primary"
        />
      </div>

      {/* Recent Suspicious Pairs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Most Suspicious Pairs</h2>
            <p className="text-sm text-muted-foreground">Top project pairs flagged for code overlap</p>
          </div>
          <Button variant="outline" onClick={() => navigate('/suspicious')}>
            View All
          </Button>
        </div>
        
        <DataTable
          columns={suspiciousColumns}
          data={similarities}
          isLoading={isLoading}
          onRowClick={(item) => navigate(`/compare/${item.project_a_id}/${item.project_b_id}`)}
          emptyMessage="No suspicious pairs detected in storage"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <button
          onClick={() => navigate('/projects')}
          className="group rounded-xl border border-border bg-card p-6 text-left transition-all hover:border-primary/50 hover:shadow-lg card-gradient"
        >
          <FolderOpen className="mb-4 h-8 w-8 text-primary transition-transform group-hover:scale-110" />
          <h3 className="font-semibold text-foreground">Browse Submissions</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            View extracted code files, languages, and commit history telemetry
          </p>
        </button>

        <button
          onClick={() => navigate('/suspicious')}
          className="group rounded-xl border border-border bg-card p-6 text-left transition-all hover:border-warning/50 hover:shadow-lg card-gradient"
        >
          <AlertTriangle className="mb-4 h-8 w-8 text-warning transition-transform group-hover:scale-110" />
          <h3 className="font-semibold text-foreground">Review Suspicious Pairs</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Investigate flagged project pairs with side-by-side diff highlighting
          </p>
        </button>

        <button
          onClick={() => api.downloadReport()}
          className="group rounded-xl border border-border bg-card p-6 text-left transition-all hover:border-success/50 hover:shadow-lg card-gradient"
        >
          <GitCompare className="mb-4 h-8 w-8 text-success transition-transform group-hover:scale-110" />
          <h3 className="font-semibold text-foreground">Export Audit Report</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Download CSV report of calculated similarity and containment scores
          </p>
        </button>
      </div>
    </div>
  );
}
