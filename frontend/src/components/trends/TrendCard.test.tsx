import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import TrendCard from './TrendCard'
import { useTrendStore } from '@/store/trends'

// Mock Framer Motion to bypass layout animation dependencies in test runner environment
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, className, onClick, ...props }: any) => (
      <div className={className} onClick={onClick} {...props}>
        {children}
      </div>
    ),
  },
  AnimatePresence: ({ children }: any) => children,
}))

// Mock mini sparkline canvas/svg component
vi.mock('./MiniSparkline', () => ({
  default: () => <div data-testid="mini-sparkline">Sparkline</div>,
}))

describe('TrendCard Component', () => {
  const mockTrend = {
    id: 'trend-123',
    name: 'Zero Knowledge Rollups Scaling',
    status: 'emerging' as const,
    virality_score: 85,
    confidence: 0.9,
    platforms: ['twitter', 'reddit'],
    signal_count: 5,
    first_seen: '2026-06-25',
    description: 'Privacy scaling layer 2 rollups breakthroughs.',
  }

  beforeEach(() => {
    vi.resetAllMocks()
    useTrendStore.setState({
      selectedTrendId: null,
      trends: [mockTrend],
    })
  })

  it('renders general trend card information in unselected state', () => {
    render(<TrendCard trend={mockTrend} index={0} />)
    
    expect(screen.getByText('Zero Knowledge Rollups Scaling')).toBeInTheDocument()
    expect(screen.getByText('#twitter')).toBeInTheDocument()
    expect(screen.getByText('#reddit')).toBeInTheDocument()
    expect(screen.getByText('Score: 85%')).toBeInTheDocument()
    
    // Detailed sections are not rendered in unselected state
    expect(screen.queryByText(/🧬 GNN Propagation & Influence/i)).not.toBeInTheDocument()
  })

  it('renders detailed co-equal comparison and GNN fallback sections in selected state', () => {
    // Select the card
    useTrendStore.setState({
      selectedTrendId: 'trend-123',
    })

    const selectedTrend = {
      ...mockTrend,
      propagationData: {
        nodes: [{ id: 'Twitter', platform: 'twitter', influence: 0.88 }],
        edges: [],
        algorithm: 'pagerank-fallback',
      },
      comparisonData: {
        directional_agreement: 'not_directly_comparable',
        empirical_ensemble: { status: 'insufficient_data' },
        simulated_social_reaction: {
          virality_coefficient: 0.72,
          decay_probability: 0.15,
          mainstream_eta_hours: 48,
          twitter_actions: [
            {
              action_type: 'CREATE_POST',
              agent_name: 'zk_dev',
              action_args: { content: 'ZK rollups are the future of L2 scaling!' }
            }
          ]
        }
      }
    }

    render(<TrendCard trend={selectedTrend} index={0} />)

    // Co-equal predictions block
    expect(screen.getByText(/🧬 Co-Equal Prediction Comparison/i)).toBeInTheDocument()
    
    // Check empirical insufficient data fallback render
    expect(screen.getByText('Confidence Building Stage')).toBeInTheDocument()
    expect(screen.getByText(/The empirical model is accumulating/i)).toBeInTheDocument()

    // PageRank fallback badge
    expect(screen.getByText('PageRank Fallback')).toBeInTheDocument()
    expect(screen.getByText('Community Influence Scoring (PageRank Fallback):')).toBeInTheDocument()
    expect(screen.getByText('0.88')).toBeInTheDocument()

    // Simulated Agent posts
    expect(screen.getByText('@zk_dev:')).toBeInTheDocument()
    expect(screen.getByText(/ZK rollups are the future/i)).toBeInTheDocument()
  })
})
