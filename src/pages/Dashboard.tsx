import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderOpen, 
  AlertTriangle, 
  GitCompare,
  TrendingUp,
  Shield
} from 'lucide-react';
import { api } from '@/services/api';
import { Project, Similarity } from '@/types';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { DataTable } from '@/components/common/DataTable';
import { RiskBadge } from '@/components/common/RiskBadge';
import { SimilarityBar } from '@/components/common/SimilarityBar';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [similarities, setSimilarities] = useState<Similarity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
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
    }
    loadData();
  }, []);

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
        description="Overview of hackathon submission analysis"
        icon={LayoutDashboard}
        actions={
          <Button onClick={() => navigate('/upload')}>
            Upload New Project
          </Button>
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
            <p className="text-sm text-muted-foreground">Top submissions requiring review</p>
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
          emptyMessage="No suspicious pairs detected"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <button
          onClick={() => navigate('/projects')}
          className="group rounded-xl border border-border bg-card p-6 text-left transition-all hover:border-primary/50 hover:shadow-lg card-gradient"
        >
          <FolderOpen className="mb-4 h-8 w-8 text-primary transition-transform group-hover:scale-110" />
          <h3 className="font-semibold text-foreground">Browse Projects</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            View all uploaded submissions and their analysis results
          </p>
        </button>

        <button
          onClick={() => navigate('/suspicious')}
          className="group rounded-xl border border-border bg-card p-6 text-left transition-all hover:border-warning/50 hover:shadow-lg card-gradient"
        >
          <AlertTriangle className="mb-4 h-8 w-8 text-warning transition-transform group-hover:scale-110" />
          <h3 className="font-semibold text-foreground">Review Suspicious</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Investigate flagged project pairs with high similarity
          </p>
        </button>

        <button
          onClick={() => api.downloadReport()}
          className="group rounded-xl border border-border bg-card p-6 text-left transition-all hover:border-success/50 hover:shadow-lg card-gradient"
        >
          <GitCompare className="mb-4 h-8 w-8 text-success transition-transform group-hover:scale-110" />
          <h3 className="font-semibold text-foreground">Export Report</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Download CSV report of all similarity analysis results
          </p>
        </button>
      </div>
    </div>
  );
}
