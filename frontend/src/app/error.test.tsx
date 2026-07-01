import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ErrorBoundaryComponent from './error'

describe('Route Error Boundary Component', () => {
  it('renders error page layout with custom error message and digest ID', () => {
    const mockError = new Error('Database connection timeout') as Error & { digest?: string }
    mockError.digest = 'digest-uuid-12345'
    const mockReset = vi.fn()

    render(<ErrorBoundaryComponent error={mockError} reset={mockReset} />)

    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    expect(screen.getByText('Database connection timeout')).toBeInTheDocument()
    expect(screen.getByText('Error ID: digest-uuid-12345')).toBeInTheDocument()
  })

  it('triggers the reset function when Try Again is clicked', () => {
    const mockError = new Error('Dynamic render failed')
    const mockReset = vi.fn()

    render(<ErrorBoundaryComponent error={mockError} reset={mockReset} />)

    const tryAgainButton = screen.getByRole('button', { name: /Try again/i })
    fireEvent.click(tryAgainButton)

    expect(mockReset).toHaveBeenCalledTimes(1)
  })
})
