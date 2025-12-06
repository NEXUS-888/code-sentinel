import { cn } from '@/lib/utils';
import { getRiskLevel } from '@/types';

interface SimilarityBarProps {
  value: number;
  showLabel?: boolean;
  size?: 'sm' | 'default';
}

export function SimilarityBar({ value, showLabel = true, size = 'default' }: SimilarityBarProps) {
  const percentage = Math.round(value * 100);
  const level = getRiskLevel(value);

  return (
    <div className="flex items-center gap-3">
      <div className={cn(
        'flex-1 rounded-full bg-secondary overflow-hidden',
        size === 'sm' ? 'h-1.5' : 'h-2'
      )}>
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            level === 'high' && 'bg-destructive',
            level === 'medium' && 'bg-warning',
            level === 'low' && 'bg-success'
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <span className={cn(
          'font-mono font-medium tabular-nums',
          size === 'sm' ? 'text-xs' : 'text-sm',
          level === 'high' && 'text-destructive',
          level === 'medium' && 'text-warning',
          level === 'low' && 'text-success'
        )}>
          {percentage}%
        </span>
      )}
    </div>
  );
}
