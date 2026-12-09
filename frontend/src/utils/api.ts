const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  count?: number;
  unreadCount?: number;
  error?: string;
  token?: string;
  user?: any;
}

/**
 * Universal fetch wrapper for the Al-Muallim Express backend
 */
export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit & { token?: string } = {}
): Promise<ApiResponse<T>> {
  const { token, headers, ...rest } = options;

  const resolvedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };

  if (token) {
    resolvedHeaders['Authorization'] = `Bearer ${token}`;
  }

  try {
    const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const res = await fetch(url, {
      ...rest,
      headers: resolvedHeaders,
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const text = await res.text();
      return {
        success: false,
        message: `Server returned ${res.status} (${res.statusText}): ${text.slice(0, 120)}`,
      };
    }

    const data = await res.json();
    return data;
  } catch (err) {
    console.error(`API Fetch Error on ${endpoint}:`, err);
    return {
      success: false,
      message: 'Failed to connect to backend server. Make sure it is running on port 5000.',
    };
  }
}