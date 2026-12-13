const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// An error that remembers the HTTP status (401, 409, ...)
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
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
    throw new ApiError(res.status, data?.error || 'Something went wrong');
  }

  return data;
}