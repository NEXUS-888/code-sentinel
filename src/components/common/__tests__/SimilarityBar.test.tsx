import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SimilarityBar } from '../SimilarityBar';

describe('SimilarityBar UI Component Tests', () => {
  it('should render percentage text correctly', () => {
    render(<SimilarityBar value={0.78} />);
    expect(screen.getByText('78%')).toBeInTheDocument();
  });

  it('should format percentage without text if showLabel is false', () => {
    render(<SimilarityBar value={0.50} showLabel={false} />);
    expect(screen.queryByText('50%')).toBeNull();
  });
});
