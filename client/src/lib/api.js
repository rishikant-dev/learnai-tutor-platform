class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

let tokenGetter = null;

export function setClerkTokenGetter(fn) {
  tokenGetter = fn;
}

export async function apiRequest(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  let token = null;
  if (tokenGetter) {
    try {
      token = await tokenGetter();
    } catch {
      token = null;
    }
  }

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || 'Invalid server response' };
  }

  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data?.details);
  }

  return data;
}
