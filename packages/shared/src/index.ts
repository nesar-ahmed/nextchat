/**
 * Contracts shared between the NestJS API and the Next.js client.
 * Types only — no runtime dependencies.
 */

export interface User {
  id: string;
  email?: string;
  username: string;
  displayName: string;
  avatar?: string;
  bio?: string;
  location?: string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export type ConversationType = 'global' | 'direct';

export interface ChatMessage {
  id: string;
  conversationId: string;
  content: string;
  sender: User;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  type: ConversationType;
  title: string;
  avatar?: string;
  participant?: User;
  lastMessage?: ChatMessage;
  unreadCount: number;
  updatedAt: string;
}

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  username: string;
  displayName?: string;
  password: string;
}

export interface CreateDirectConversationInput {
  userId: string;
}

export interface SendConversationMessageInput {
  conversationId: string;
  content: string;
}

export interface ConversationTypingInput {
  conversationId: string;
  typing: boolean;
}

export interface ConversationTypingEvent {
  conversationId: string;
  userId: string;
  displayName: string;
  typing: boolean;
}

export interface SendMessageAck {
  ok: boolean;
  message?: ChatMessage;
  error?: string;
}

export interface ServerToClientEvents {
  'chat:message': (message: ChatMessage) => void;
  'conversation:message': (message: ChatMessage) => void;
  'conversation:updated': (conversation: ConversationSummary) => void;
  'conversation:typing': (payload: ConversationTypingEvent) => void;
  'online:count': (count: number) => void;
  'chat:error': (payload: { message: string }) => void;
}

export interface ClientToServerEvents {
  'chat:send': (content: string, ack?: (result: SendMessageAck) => void) => void;
  'conversation:send': (
    payload: SendConversationMessageInput,
    ack?: (result: SendMessageAck) => void,
  ) => void;
  'conversation:read': (conversationId: string) => void;
  'conversation:typing': (payload: ConversationTypingInput) => void;
}
