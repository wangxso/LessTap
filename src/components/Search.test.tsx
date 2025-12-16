import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Search from './Search';

describe('Search Component', () => {
  let mockOnSearch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockOnSearch = vi.fn();
    vi.clearAllMocks();
  });

  it('should render search input with search engine selector', () => {
    render(<Search onSearch={mockOnSearch} searchEngine="google" />);
    
    const input = screen.getByTestId('search-input');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('placeholder', 'Search with Google...');
    
    const engineButton = screen.getByTestId('search-engine-button');
    expect(engineButton).toBeInTheDocument();
  });

  it('should use default search engine when not provided', () => {
    render(<Search onSearch={mockOnSearch} />);
    
    const input = screen.getByTestId('search-input');
    expect(input).toHaveAttribute('placeholder', 'Search with Google...');
  });

  it('should call onSearch with debounced value', async () => {
    render(<Search onSearch={mockOnSearch} debounceMs={100} />);
    
    const input = screen.getByTestId('search-input');
    await userEvent.type(input, 'test query');

    // Should not call immediately
    expect(mockOnSearch).not.toHaveBeenCalledWith('test query');

    // Should call after debounce delay
    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledWith('test query');
    }, { timeout: 500 });
  });

  it('should show clear button when input has value', async () => {
    render(<Search onSearch={mockOnSearch} />);
    
    const input = screen.getByTestId('search-input');
    
    // Clear button should not be visible initially
    expect(screen.queryByTestId('search-clear-button')).not.toBeInTheDocument();

    // Type something
    await userEvent.type(input, 'test');

    // Clear button should appear
    expect(screen.getByTestId('search-clear-button')).toBeInTheDocument();
  });

  it('should clear input when clear button is clicked', async () => {
    render(<Search onSearch={mockOnSearch} debounceMs={100} />);
    
    const input = screen.getByTestId('search-input') as HTMLInputElement;
    
    // Type something
    await userEvent.type(input, 'test query');
    expect(input.value).toBe('test query');

    // Click clear button
    const clearButton = screen.getByTestId('search-clear-button');
    await userEvent.click(clearButton);

    // Input should be cleared
    expect(input.value).toBe('');

    // Should call onSearch with empty string after debounce
    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledWith('');
    }, { timeout: 500 });
  });

  it('should clear input when Escape key is pressed', async () => {
    render(<Search onSearch={mockOnSearch} debounceMs={100} />);
    
    const input = screen.getByTestId('search-input') as HTMLInputElement;
    
    // Type something
    await userEvent.type(input, 'test query');
    expect(input.value).toBe('test query');

    // Press Escape
    await userEvent.type(input, '{Escape}');

    // Input should be cleared
    expect(input.value).toBe('');

    // Should call onSearch with empty string after debounce
    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledWith('');
    }, { timeout: 500 });
  });

  it('should debounce multiple rapid inputs', async () => {
    render(<Search onSearch={mockOnSearch} debounceMs={200} />);
    
    const input = screen.getByTestId('search-input');
    
    // Type rapidly
    await userEvent.type(input, 'a');
    await userEvent.type(input, 'b');
    await userEvent.type(input, 'c');

    // Should not call onSearch for each keystroke
    expect(mockOnSearch).not.toHaveBeenCalled();

    // Should only call once after debounce with final value
    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledTimes(1);
      expect(mockOnSearch).toHaveBeenCalledWith('abc');
    }, { timeout: 500 });
  });

  it('should have proper accessibility attributes', () => {
    render(<Search onSearch={mockOnSearch} searchEngine="google" />);
    
    const input = screen.getByTestId('search-input');
    expect(input).toHaveAttribute('aria-label', 'Search with Google');

    // Type to show clear button
    userEvent.type(input, 'test');

    waitFor(() => {
      const clearButton = screen.getByTestId('search-clear-button');
      expect(clearButton).toHaveAttribute('aria-label', 'Clear search');
    });
  });

  it('should call onSearch with empty string on initial render', async () => {
    render(<Search onSearch={mockOnSearch} debounceMs={100} />);
    
    // Should call onSearch with empty string after debounce
    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledWith('');
    }, { timeout: 500 });
  });
});
