import { cn } from '@/lib/utils';

interface CodeViewerProps {
  code: string;
  language: string;
  highlightLines?: number[];
  showLineNumbers?: boolean;
  title?: string;
}

export function CodeViewer({ 
  code, 
  language, 
  highlightLines = [], 
  showLineNumbers = true,
  title 
}: CodeViewerProps) {
  const lines = code.split('\n');

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-code-bg">
      {title && (
        <div className="flex items-center justify-between border-b border-border bg-secondary/30 px-4 py-2">
          <span className="font-mono text-sm text-muted-foreground">{title}</span>
          <span className="rounded bg-primary/20 px-2 py-0.5 font-mono text-xs text-primary">
            {language}
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <pre className="p-4 text-sm">
          {lines.map((line, index) => {
            const lineNumber = index + 1;
            const isHighlighted = highlightLines.includes(lineNumber);
            
            return (
              <div
                key={index}
                className={cn(
                  'flex',
                  isHighlighted && 'bg-code-highlight/20 -mx-4 px-4 border-l-2 border-code-highlight'
                )}
              >
                {showLineNumbers && (
                  <span className="mr-4 w-8 flex-shrink-0 text-right font-mono text-muted-foreground/50 select-none">
                    {lineNumber}
                  </span>
                )}
                <code className="font-mono text-foreground/90">{line || ' '}</code>
              </div>
            );
          })}
        </pre>
      </div>
    </div>
  );
}
