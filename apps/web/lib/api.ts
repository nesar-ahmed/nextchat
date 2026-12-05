import type {
  AuthResponse,
  ChatMessage,
  ConversationSummary,
  LoginInput,
  RegisterInput,
  User,
} from '@nextchat/shared';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/$/,
  '',
);
export const ASSET_URL = `${API_URL}/assets`;

const TOKEN_KEY = 'nextchat.token';
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string): void {
  authToken = token;
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  authToken = null;
  if (typeof window !== 'undefined') localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (authToken) headers.set('Authorization', `Bearer ${authToken}`);

  const response = await fetch(`${API_URL}/api${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.';
    try {
      const body = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(body.message)) message = body.message.join(', ');
      else if (body.message) message = body.message;
    } catch {
      // Non-JSON error body.
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}

function conversationMessagesPath(conversationId: string, limit = 50, before?: string): string {
  const params = new URLSearchParams({ limit: String(limit) });
  if (before) params.set('before', before);
  return `/chat/conversations/${encodeURIComponent(conversationId)}/messages?${params.toString()}`;
}

export const api = {
  register(input: RegisterInput): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  login(input: LoginInput): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  me(): Promise<User> {
    return request<User>('/auth/me');
  },

  conversations(): Promise<ConversationSummary[]> {
    return request<ConversationSummary[]>('/chat/conversations');
  },

  createDirectConversation(userId: string): Promise<ConversationSummary> {
    return request<ConversationSummary>('/chat/conversations/direct', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },

  conversationMessages(
    conversationId: string,
    limit = 50,
    before?: string,
  ): Promise<ChatMessage[]> {
    return request<ChatMessage[]>(conversationMessagesPath(conversationId, limit, before));
  },

  sendConversationMessage(conversationId: string, content: string): Promise<ChatMessage> {
    return request<ChatMessage>(
      `/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ content }),
      },
    );
  },

  markConversationRead(conversationId: string): Promise<void> {
    return request<void>(`/chat/conversations/${encodeURIComponent(conversationId)}/read`, {
      method: 'POST',
    });
  },

  searchUsers(query = ''): Promise<User[]> {
    const params = new URLSearchParams();
    if (query.trim()) params.set('query', query.trim());
    const suffix = params.toString();
    return request<User[]>(`/users/search${suffix ? `?${suffix}` : ''}`);
  },

  messages(limit = 50): Promise<ChatMessage[]> {
    return request<ChatMessage[]>(`/chat/messages?limit=${limit}`);
  },

  sendMessage(content: string): Promise<ChatMessage> {
    return request<ChatMessage>('/chat/messages', {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },
};
