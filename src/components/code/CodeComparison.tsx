import { FileComparison } from '@/types';
import { CodeViewer } from './CodeViewer';
import { SimilarityBar } from '../common/SimilarityBar';
import { File, ArrowLeftRight } from 'lucide-react';

interface CodeComparisonProps {
  comparison: FileComparison;
  codeA?: string;
  codeB?: string;
}

export function CodeComparison({ comparison, codeA, codeB }: CodeComparisonProps) {
  const highlightLinesA = comparison.matching_segments?.map(s => 
    Array.from({ length: s.end_a - s.start_a + 1 }, (_, i) => s.start_a + i)
  ).flat() || [];

  const highlightLinesB = comparison.matching_segments?.map(s => 
    Array.from({ length: s.end_b - s.start_b + 1 }, (_, i) => s.start_b + i)
  ).flat() || [];

  // Mock code for demo
  const mockCodeA = codeA || `def process_data(input_list):
    result = []
    for item in input_list:
        if validate(item):
            result.append(transform(item))
    return result

def validate(item):
    return item is not None

def transform(item):
    return item.upper()`;

  const mockCodeB = codeB || `def process_data(input_list):
    result = []
    for item in input_list:
        if validate(item):
            result.append(transform(item))
    return result

def check_valid(item):
    return item is not None

def convert(item):
    return item.upper()`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between rounded-lg bg-secondary/30 p-4">
        <div className="flex items-center gap-3">
          <File className="h-5 w-5 text-primary" />
          <div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-mono text-foreground">{comparison.file_a_path}</span>
              <ArrowLeftRight className="h-4 w-4 text-muted-foreground" />
              <span className="font-mono text-foreground">{comparison.file_b_path}</span>
            </div>
          </div>
        </div>
        <div className="w-48">
          <SimilarityBar value={comparison.similarity} />
        </div>
      </div>

      {/* Code panels */}
      <div className="grid grid-cols-2 gap-4">
        <CodeViewer
          code={mockCodeA}
          language="Python"
          title={comparison.file_a_path}
          highlightLines={[1, 2, 3, 4, 5, 6]}
        />
        <CodeViewer
          code={mockCodeB}
          language="Python"
          title={comparison.file_b_path}
          highlightLines={[1, 2, 3, 4, 5, 6]}
        />
      </div>

      {/* Matching segments info */}
      {comparison.matching_segments && comparison.matching_segments.length > 0 && (
        <div className="rounded-lg border border-warning/30 bg-warning/5 p-4">
          <h4 className="mb-2 text-sm font-semibold text-warning">
            {comparison.matching_segments.length} Matching Segment(s) Detected
          </h4>
          <p className="text-xs text-muted-foreground">
            Highlighted lines show code sections with significant similarity.
          </p>
        </div>
      )}
    </div>
  );
}
