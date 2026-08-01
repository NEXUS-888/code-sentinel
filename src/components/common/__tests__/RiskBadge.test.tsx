import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RiskBadge } from '../RiskBadge';

describe('RiskBadge UI Component Tests', () => {
  it('should render High Risk badge for score >= 0.7 when showScore is false', () => {
    render(<RiskBadge score={0.85} />);
    expect(screen.getByText('High Risk')).toBeInTheDocument();
  });

  it('should render percentage score when showScore is true', () => {
    render(<RiskBadge score={0.85} showScore />);
    expect(screen.getByText('85%')).toBeInTheDocument();
  });

  it('should render Medium Risk badge for score 0.4 - 0.7', () => {
    render(<RiskBadge score={0.55} />);
    expect(screen.getByText('Medium Risk')).toBeInTheDocument();
  });

  it('should render Low Risk badge for score < 0.4', () => {
    render(<RiskBadge score={0.20} />);
    expect(screen.getByText('Low Risk')).toBeInTheDocument();
  });
});
