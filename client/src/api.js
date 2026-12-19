const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// An error that remembers the HTTP status (401, 409, ...)
export class ApiError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field; // which input the error belongs to, if the API said
  }
}

// AuthContext registers a function here that runs when a session has ended
let onUnauthorized = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Every call to the API goes through this one function
export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include', // send the login cookie
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch only throws when the request never got an answer
    throw new ApiError(0, "Can't reach the server. Please try again.");
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    // A 401 on a normal call means the session ended.
    // Skip /auth/ paths: a 401 there is expected (wrong password, not logged in yet).
    if (res.status === 401 && !path.startsWith('/auth/') && onUnauthorized) {
      onUnauthorized();
    }
    throw new ApiError(res.status, data?.error || 'Something went wrong', data?.field);
  }

  return data;
}