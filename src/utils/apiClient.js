/**
 * Centralized fetch wrapper for making authenticated requests to the backend.
 * Automatically injects the JWT access token into the headers.
 */
let isLoggingOut = false;

export default async function apiClient(endpoint, options = {}) {
  const headers = {
    ...options.headers,
  };
  
  // Only default to JSON if we aren't uploading a file (FormData)
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
  }

  // Inject CSRF token for mutating requests
  const method = (options.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrfToken = document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.split('=')[1]
      || document.querySelector('meta[name="csrf-token"]')?.content;
    if (csrfToken) {
      headers['X-CSRFToken'] = csrfToken;
    }
  }

  const response = await fetch(endpoint, {
    ...options,
    credentials: 'include',
    headers,
  });

  console.log(`[apiClient] ${options.method || 'GET'} ${endpoint} payload:`, options.body);
  if (!response.ok) {
    const errorBody = await response.clone().text().catch(() => '');
    console.log(`[apiClient] ${options.method || 'GET'} ${endpoint} response:`, response.status, errorBody);
  }

  // If the token is expired or invalid, log out the user (only once, not per-request)
  if (response.status === 401 && !isLoggingOut) {
    isLoggingOut = true;
    
    // Call the logout endpoint to clear the HttpOnly cookies
    fetch('/api/v1/auth/logout/', { method: 'DELETE', credentials: 'include' })
      .finally(() => {
        localStorage.removeItem('cyber_user');
        window.location.href = '/';
      });
  }

  return response;
}
