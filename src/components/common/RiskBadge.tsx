import { Badge } from '@/components/ui/badge';
import { getRiskLevel, RiskLevel } from '@/types';
import { cn } from '@/lib/utils';

interface RiskBadgeProps {
  score: number;
  showScore?: boolean;
  size?: 'sm' | 'default';
}

const riskConfig: Record<RiskLevel, { label: string; variant: 'success' | 'warning' | 'danger' }> = {
  low: { label: 'Low Risk', variant: 'success' },
  medium: { label: 'Medium Risk', variant: 'warning' },
  high: { label: 'High Risk', variant: 'danger' },
};

export function RiskBadge({ score, showScore = false, size = 'default' }: RiskBadgeProps) {
  const level = getRiskLevel(score);
  const config = riskConfig[level];

  return (
    <Badge 
      variant={config.variant}
      className={cn(
        'gap-1.5',
        size === 'sm' && 'text-[10px] px-2 py-0'
      )}
    >
      <span className={cn(
        'h-1.5 w-1.5 rounded-full animate-pulse',
        level === 'high' && 'bg-destructive',
        level === 'medium' && 'bg-warning',
        level === 'low' && 'bg-success'
      )} />
      {showScore ? `${(score * 100).toFixed(0)}%` : config.label}
    </Badge>
  );
}
