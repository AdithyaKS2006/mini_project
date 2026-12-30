import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from './apiClient';

describe('apiClient', () => {
  beforeEach(() => {
    // Reset mocks and localStorage before each test
    global.fetch = vi.fn(() =>
      Promise.resolve({
        status: 200,
        json: () => Promise.resolve({ data: 'success' }),
      })
    );
    localStorage.clear();
  });

  it('injects Authorization header when token exists in localStorage', async () => {
    localStorage.setItem('access_token', 'fake-jwt-token');
    
    await apiClient('/api/v1/test');
    
    expect(global.fetch).toHaveBeenCalledWith('/api/v1/test', expect.objectContaining({
      headers: expect.objectContaining({
        'Authorization': 'Bearer fake-jwt-token',
        'Content-Type': 'application/json'
      })
    }));
  });

  it('does not inject Authorization header when token is missing', async () => {
    await apiClient('/api/v1/test');
    
    expect(global.fetch).toHaveBeenCalledWith('/api/v1/test', expect.objectContaining({
      headers: {
        'Content-Type': 'application/json'
      }
    }));
  });
});
