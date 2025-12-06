import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Download, Filter, ArrowUpDown } from 'lucide-react';
import { api } from '@/services/api';
import { Similarity } from '@/types';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { RiskBadge } from '@/components/common/RiskBadge';
import { SimilarityBar } from '@/components/common/SimilarityBar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

export default function SuspiciousPairs() {
  const navigate = useNavigate();
  const [similarities, setSimilarities] = useState<Similarity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [minScore, setMinScore] = useState(0);
  const [sortField, setSortField] = useState<'suspicion_score' | 'max_similarity'>('suspicion_score');

  useEffect(() => {
    async function loadSimilarities() {
      setIsLoading(true);
      try {
        const data = await api.getSimilarities(minScore / 100);
        setSimilarities(data);
      } finally {
        setIsLoading(false);
      }
    }
    loadSimilarities();
  }, [minScore]);

  const sortedSimilarities = [...similarities].sort((a, b) => 
    sortField === 'suspicion_score' 
      ? b.suspicion_score - a.suspicion_score
      : b.max_similarity - a.max_similarity
  );

  const highRiskCount = similarities.filter(s => s.suspicion_score >= 0.7).length;
  const mediumRiskCount = similarities.filter(s => s.suspicion_score >= 0.4 && s.suspicion_score < 0.7).length;

  const columns = [
    {
      key: 'project_a',
      header: 'Project A',
      render: (item: Similarity) => (
        <span className="font-medium text-foreground">{item.project_a_name}</span>
      ),
    },
    {
      key: 'project_b',
      header: 'Project B',
      render: (item: Similarity) => (
        <span className="font-medium text-foreground">{item.project_b_name}</span>
      ),
    },
    {
      key: 'avg_similarity',
      header: 'Avg Similarity',
      render: (item: Similarity) => (
        <div className="w-28">
          <SimilarityBar value={item.avg_similarity} size="sm" />
        </div>
      ),
    },
    {
      key: 'max_similarity',
      header: 'Max Similarity',
      render: (item: Similarity) => (
        <div className="w-28">
          <SimilarityBar value={item.max_similarity} size="sm" />
        </div>
      ),
    },
    {
      key: 'matching_file_count',
      header: 'Matches',
      render: (item: Similarity) => (
        <span className="font-mono text-sm">{item.matching_file_count} files</span>
      ),
    },
    {
      key: 'suspicion_score',
      header: 'Risk Level',
      render: (item: Similarity) => (
        <div className="flex items-center gap-2">
          <RiskBadge score={item.suspicion_score} />
          <span className="font-mono text-xs text-muted-foreground">
            {(item.suspicion_score * 100).toFixed(0)}%
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: Similarity) => (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/compare/${item.project_a_id}/${item.project_b_id}`);
          }}
        >
          Compare
        </Button>
      ),
      className: 'text-right',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suspicious Pairs"
        description="Project pairs flagged for similarity review"
        icon={AlertTriangle}
        actions={
          <Button onClick={() => api.downloadReport()}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        }
      />

      {/* Summary Stats */}
      <div className="flex gap-4">
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2">
          <span className="text-sm text-muted-foreground">High Risk: </span>
          <span className="font-bold text-destructive">{highRiskCount}</span>
        </div>
        <div className="rounded-lg border border-warning/30 bg-warning/5 px-4 py-2">
          <span className="text-sm text-muted-foreground">Medium Risk: </span>
          <span className="font-bold text-warning">{mediumRiskCount}</span>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-2">
          <span className="text-sm text-muted-foreground">Total Pairs: </span>
          <span className="font-bold text-foreground">{similarities.length}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-6 rounded-xl border border-border bg-card p-4 card-gradient">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">Filters</span>
        </div>
        
        <div className="flex-1 max-w-xs space-y-2">
          <Label className="text-sm text-muted-foreground">
            Minimum Suspicion Score: {minScore}%
          </Label>
          <Slider
            value={[minScore]}
            onValueChange={([value]) => setMinScore(value)}
            max={100}
            step={5}
            className="w-full"
          />
        </div>

        <div className="flex gap-2">
          <Button
            variant={sortField === 'suspicion_score' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSortField('suspicion_score')}
          >
            <ArrowUpDown className="mr-1 h-3 w-3" />
            By Risk
          </Button>
          <Button
            variant={sortField === 'max_similarity' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSortField('max_similarity')}
          >
            <ArrowUpDown className="mr-1 h-3 w-3" />
            By Similarity
          </Button>
        </div>
      </div>

      {/* Results Table */}
      <DataTable
        columns={columns}
        data={sortedSimilarities}
        isLoading={isLoading}
        onRowClick={(item) => navigate(`/compare/${item.project_a_id}/${item.project_b_id}`)}
        emptyMessage="No suspicious pairs found matching your filters"
      />
    </div>
  );
}
