import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import App from './App';

// Mock matchMedia for jsdom
window.matchMedia = window.matchMedia || function() {
    return {
        matches: false,
        addListener: function() {},
        removeListener: function() {}
    };
};

describe('App Component', () => {
  it('renders without crashing and displays the loading screen initially', () => {
    render(<App />);
    const loadingText = screen.getByText(/Initializing Neural Link/i);
    expect(loadingText).toBeInTheDocument();
  });
});
