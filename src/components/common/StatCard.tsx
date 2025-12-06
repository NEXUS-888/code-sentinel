import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  variant?: 'default' | 'primary' | 'warning' | 'danger';
}

export function StatCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  trend, 
  trendValue,
  variant = 'default' 
}: StatCardProps) {
  return (
    <div className={cn(
      "rounded-xl border border-border p-6 card-gradient card-shadow animate-fade-in",
      variant === 'primary' && 'border-primary/30 bg-primary/5',
      variant === 'warning' && 'border-warning/30 bg-warning/5',
      variant === 'danger' && 'border-destructive/30 bg-destructive/5'
    )}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
          {trend && trendValue && (
            <div className={cn(
              'flex items-center gap-1 text-xs font-medium',
              trend === 'up' && 'text-success',
              trend === 'down' && 'text-destructive',
              trend === 'neutral' && 'text-muted-foreground'
            )}>
              {trend === 'up' && '↑'}
              {trend === 'down' && '↓'}
              {trendValue}
            </div>
          )}
        </div>
        <div className={cn(
          'rounded-lg p-3',
          variant === 'default' && 'bg-primary/10',
          variant === 'primary' && 'bg-primary/20',
          variant === 'warning' && 'bg-warning/20',
          variant === 'danger' && 'bg-destructive/20'
        )}>
          <Icon className={cn(
            'h-5 w-5',
            variant === 'default' && 'text-primary',
            variant === 'primary' && 'text-primary',
            variant === 'warning' && 'text-warning',
            variant === 'danger' && 'text-destructive'
          )} />
        </div>
      </div>
    </div>
  );
}
