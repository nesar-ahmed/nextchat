'use client';

import type {
  ChatMessage,
  ConversationSummary,
  ConversationTypingEvent,
  User,
} from '@nextchat/shared';
import { Loader2, MessageCircle, SendHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatHeader } from '@/components/ChatHeader';
import { ConversationList } from '@/components/ConversationList';
import { MessageBubble } from '@/components/MessageBubble';
import { NewConversationDialog } from '@/components/NewConversationDialog';
import { api, ApiError, clearToken, getStoredToken, setAuthToken } from '@/lib/api';
import { connectSocket, disconnectSocket, getSocket } from '@/lib/socket';
import { cn, formatDayLabel, getErrorMessage, isSameDayValue } from '@/lib/utils';

function sortConversations(items: ConversationSummary[]): ConversationSummary[] {
  return [...items].sort((first, second) => {
    if (first.type !== second.type) return first.type === 'global' ? -1 : 1;
    return second.updatedAt.localeCompare(first.updatedAt);
  });
}

const PAGE_SIZE = 50;

export function ChatRoom() {
  const router = useRouter();
  const [me, setMe] = useState<User | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [typingByConversation, setTypingByConversation] = useState<Record<string, string>>({});
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(0);
  const [connected, setConnected] = useState(false);
  const [dark, setDark] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const meRef = useRef<User | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingClearTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const lastTypingSentRef = useRef(0);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) ?? null,
    [activeId, conversations],
  );

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    meRef.current = me;
  }, [me]);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  const upsertConversation = useCallback((summary: ConversationSummary) => {
    setConversations((current) => {
      const index = current.findIndex((conversation) => conversation.id === summary.id);
      if (index === -1) return sortConversations([...current, summary]);

      return sortConversations(
        current.map((conversation, position) =>
          position === index ? { ...conversation, ...summary } : conversation,
        ),
      );
    });
  }, []);

  const handleIncomingMessage = useCallback((message: ChatMessage) => {
    const active = activeIdRef.current;
    const currentUser = meRef.current;

    setMessages((current) => {
      if (message.conversationId !== active) return current;
      if (current.some((item) => item.id === message.id)) return current;
      return [...current, message];
    });

    if (active === message.conversationId && currentUser && message.sender.id !== currentUser.id) {
      void api.markConversationRead(message.conversationId).catch(() => undefined);
    }

    setConversations((current) => {
      const index = current.findIndex((conversation) => conversation.id === message.conversationId);

      if (index === -1) {
        void api
          .conversations()
          .then((list) => setConversations(list))
          .catch(() => undefined);
        return current;
      }

      const conversation = current[index];
      const isActive = conversation.id === active;
      const isOwn = currentUser ? message.sender.id === currentUser.id : false;
      const updated: ConversationSummary = {
        ...conversation,
        lastMessage: message,
        updatedAt: message.createdAt,
        unreadCount: isActive || isOwn ? 0 : conversation.unreadCount + 1,
      };

      return sortConversations(
        current.map((item, position) => (position === index ? updated : item)),
      );
    });
  }, []);

  const handleTypingEvent = useCallback((payload: ConversationTypingEvent) => {
    if (payload.userId === meRef.current?.id) return;

    const existingTimer = typingClearTimersRef.current[payload.conversationId];
    if (existingTimer) {
      clearTimeout(existingTimer);
      delete typingClearTimersRef.current[payload.conversationId];
    }

    if (!payload.typing) {
      setTypingByConversation((current) => {
        if (!(payload.conversationId in current)) return current;
        const next = { ...current };
        delete next[payload.conversationId];
        return next;
      });
      return;
    }

    setTypingByConversation((current) => ({
      ...current,
      [payload.conversationId]: payload.displayName,
    }));

    typingClearTimersRef.current[payload.conversationId] = setTimeout(() => {
      setTypingByConversation((current) => {
        const next = { ...current };
        delete next[payload.conversationId];
        return next;
      });
    }, 3_000);
  }, []);

  const loadMessages = useCallback(
    async (conversationId: string) => {
      setMessagesLoading(true);
      setError(null);

      try {
        const history = await api.conversationMessages(conversationId);
        setMessages(history);
        setHasMore(history.length >= PAGE_SIZE);
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === conversationId ? { ...conversation, unreadCount: 0 } : conversation,
          ),
        );
        await api.markConversationRead(conversationId);
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) {
          clearToken();
          router.replace('/login');
          return;
        }
        setError(getErrorMessage(caught));
      } finally {
        setMessagesLoading(false);
      }
    },
    [router],
  );

  const selectConversation = useCallback(
    (conversationId: string) => {
      setSidebarOpen(false);
      setError(null);

      if (conversationId === activeIdRef.current) return;

      setActiveId(conversationId);
      setMessages([]);
      setHasMore(false);
      void loadMessages(conversationId);
    },
    [loadMessages],
  );

  const handleConversationCreated = useCallback(
    (conversation: ConversationSummary) => {
      upsertConversation(conversation);
      setSidebarOpen(false);
      setActiveId(conversation.id);
      setMessages([]);
      setHasMore(false);
      void loadMessages(conversation.id);
    },
    [loadMessages, upsertConversation],
  );

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      router.replace('/login');
      return;
    }

    const activeToken: string = token;
    setAuthToken(activeToken);
    let cancelled = false;

    async function start(): Promise<void> {
      try {
        const [user, list] = await Promise.all([api.me(), api.conversations()]);
        if (cancelled) return;

        setMe(user);
        setConversations(sortConversations(list));
        setLoading(false);

        const first = sortConversations(list)[0] ?? null;
        if (first) {
          setActiveId(first.id);
          setMessagesLoading(true);

          try {
            const history = await api.conversationMessages(first.id);
            if (cancelled) return;

            setMessages(history);
            setConversations((current) =>
              current.map((conversation) =>
                conversation.id === first.id ? { ...conversation, unreadCount: 0 } : conversation,
              ),
            );
            await api.markConversationRead(first.id);
          } finally {
            if (!cancelled) setMessagesLoading(false);
          }
        }

        const socket = connectSocket(activeToken);
        socket.on('connect', () => {
          setConnected(true);
          setError(null);
          void api
            .conversations()
            .then((latest) => {
              if (!cancelled) setConversations(sortConversations(latest));
            })
            .catch(() => undefined);
        });
        socket.on('disconnect', () => setConnected(false));
        socket.on('connect_error', () => setConnected(false));
        socket.on('online:count', (count) => setOnline(count));
        socket.on('chat:error', (payload) => setError(payload.message));
        socket.on('conversation:updated', (summary) => {
          if (!cancelled) upsertConversation(summary);
        });
        socket.on('conversation:message', (message) => {
          if (!cancelled) handleIncomingMessage(message);
        });
        socket.on('conversation:typing', (payload) => {
          if (!cancelled) handleTypingEvent(payload);
        });
        socket.on('chat:message', (message) => {
          if (!cancelled) handleIncomingMessage(message);
        });

        if (socket.connected) setConnected(true);
      } catch (caught) {
        if (cancelled) return;
        setLoading(false);

        if (caught instanceof ApiError && caught.status === 401) {
          clearToken();
          router.replace('/login');
          return;
        }

        setError(getErrorMessage(caught));
      }
    }

    void start();

    return () => {
      cancelled = true;
      disconnectSocket();
    };
  }, [handleIncomingMessage, handleTypingEvent, router, upsertConversation]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      for (const timer of Object.values(typingClearTimersRef.current)) {
        clearTimeout(timer);
      }
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;

    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 120)}px`;
  }, [text]);

  function toggleTheme(): void {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('nextchat.theme', next ? 'dark' : 'light');
  }

  function logout(): void {
    disconnectSocket();
    clearToken();
    router.replace('/login');
  }

  function handleTextChange(value: string): void {
    setText(value);
    if (!activeId) return;

    const socket = getSocket();
    const now = Date.now();

    if (socket?.connected && value.trim() && now - lastTypingSentRef.current > 1_200) {
      socket.emit('conversation:typing', { conversationId: activeId, typing: true });
      lastTypingSentRef.current = now;
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      getSocket()?.emit('conversation:typing', { conversationId: activeId, typing: false });
    }, 1_400);
  }

  async function loadOlderMessages(): Promise<void> {
    if (!activeId || loadingOlder || messages.length === 0) return;

    setLoadingOlder(true);
    setError(null);

    try {
      const older = await api.conversationMessages(activeId, PAGE_SIZE, messages[0].createdAt);
      setMessages((current) => {
        const existing = new Set(current.map((message) => message.id));
        return [...older.filter((message) => !existing.has(message.id)), ...current];
      });
      setHasMore(older.length >= PAGE_SIZE);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setLoadingOlder(false);
    }
  }

  async function handleSend(): Promise<void> {
    const content = text.trim();
    if (!content || sending || !activeId) return;

    const conversationId = activeId;
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    getSocket()?.emit('conversation:typing', { conversationId, typing: false });

    setText('');
    setError(null);
    setSending(true);

    try {
      let message: ChatMessage;
      const socket = getSocket();

      if (socket?.connected) {
        message = await new Promise<ChatMessage>((resolve, reject) => {
          socket.emit('conversation:send', { conversationId, content }, (ack) => {
            if (ack?.ok && ack.message) resolve(ack.message);
            else reject(new Error(ack?.error ?? 'Could not send message'));
          });
        });
      } else {
        message = await api.sendConversationMessage(conversationId, content);
      }

      handleIncomingMessage(message);
    } catch (caught) {
      setError(getErrorMessage(caught));
      setText(content);
    } finally {
      setSending(false);
      requestAnimationFrame(() => textareaRef.current?.focus());
    }
  }

  if (loading || !me) {
    return (
      <div className="flex h-dvh items-center justify-center bg-chat-light dark:bg-chat-dark">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Opening your messages…</p>
        </div>
      </div>
    );
  }

  const emptyTitle = activeConversation
    ? activeConversation.type === 'global'
      ? 'No messages yet'
      : `No messages with ${activeConversation.title} yet`
    : 'Choose a conversation';

  const emptyDescription = activeConversation
    ? activeConversation.type === 'global'
      ? 'Say hello and start the conversation.'
      : 'Send the first message to get started.'
    : 'Open the conversation list to start chatting.';

  return (
    <div className="flex h-dvh bg-chat-light dark:bg-chat-dark">
      <div
        className={cn(
          'fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm transition-opacity lg:hidden',
          sidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 h-full w-[290px] border-r border-slate-200 shadow-xl transition-transform duration-200 dark:border-white/10 lg:static lg:z-auto lg:w-80 lg:translate-x-0 lg:shadow-none',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <ConversationList
          conversations={conversations}
          activeId={activeId}
          meId={me.id}
          onSelect={selectConversation}
          onNewChat={() => setNewChatOpen(true)}
          onCloseMobile={() => setSidebarOpen(false)}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <ChatHeader
          conversation={activeConversation}
          connected={connected}
          online={online}
          me={me}
          dark={dark}
          typingUser={activeId ? typingByConversation[activeId] : null}
          onToggleTheme={toggleTheme}
          onLogout={logout}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        {error && (
          <div className="fixed left-1/2 top-20 z-20 w-[min(92vw,460px)] -translate-x-1/2 animate-slide-up">
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm text-rose-700 shadow-lg dark:border-rose-500/30 dark:bg-chat-darkPanel dark:text-rose-300">
              <p className="flex-1">{error}</p>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-[10px] font-bold uppercase tracking-wide hover:underline"
              >
                Close
              </button>
            </div>
          </div>
        )}

        <main className="chat-wallpaper min-h-0 flex-1 overflow-y-auto scrollbar-thin px-3 py-4 sm:px-6">
          <div className="mx-auto flex max-w-3xl flex-col">
            {hasMore && !messagesLoading && messages.length > 0 && (
              <div className="flex justify-center pb-4">
                <button
                  type="button"
                  onClick={() => void loadOlderMessages()}
                  disabled={loadingOlder}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm backdrop-blur transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                >
                  {loadingOlder ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    'Load older messages'
                  )}
                </button>
              </div>
            )}

            {messagesLoading ? (
              <div className="flex flex-col items-center justify-center py-24">
                <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Loading messages…</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 text-brand-600 shadow-sm dark:bg-white/5 dark:text-brand-400">
                  <MessageCircle className="h-6 w-6" />
                </div>
                <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {emptyTitle}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {emptyDescription}
                </p>
              </div>
            ) : (
              messages.map((message, index) => {
                const previous = messages[index - 1];
                const showDay = !previous || !isSameDayValue(previous.createdAt, message.createdAt);
                const own = message.sender.id === me.id;
                const showSender =
                  !own && (showDay || !previous || previous.sender.id !== message.sender.id);

                return (
                  <Fragment key={message.id}>
                    {showDay && (
                      <div className="my-4 flex justify-center">
                        <span className="rounded-full bg-white/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 shadow-sm backdrop-blur dark:bg-white/10 dark:text-slate-300">
                          {formatDayLabel(message.createdAt)}
                        </span>
                      </div>
                    )}
                    <MessageBubble message={message} own={own} showSender={showSender} />
                  </Fragment>
                );
              })
            )}
            <div ref={endRef} className="h-1" />
          </div>
        </main>

        <footer className="shrink-0 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur dark:border-white/10 dark:bg-chat-darkPanel/95 sm:px-4">
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(event) => handleTextChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void handleSend();
                }
              }}
              rows={1}
              placeholder={
                activeConversation
                  ? activeConversation.type === 'global'
                    ? 'Message everyone'
                    : `Message ${activeConversation.title}`
                  : 'Choose a conversation'
              }
              disabled={!activeConversation}
              className="max-h-[120px] min-h-[44px] flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:focus:border-brand-500 dark:focus:bg-white/10 dark:focus:ring-brand-500/20"
            />
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={sending || text.trim().length === 0 || !activeConversation}
              title="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-white/10 dark:disabled:text-slate-500"
            >
              {sending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <SendHorizontal className="h-5 w-5" />
              )}
            </button>
          </div>
          <p className="mx-auto mt-1.5 hidden max-w-3xl text-[10px] text-slate-400 sm:block">
            Enter to send · Shift + Enter for a new line
          </p>
        </footer>
      </div>

      <NewConversationDialog
        open={newChatOpen}
        currentUserId={me.id}
        onClose={() => setNewChatOpen(false)}
        onCreated={handleConversationCreated}
      />
    </div>
  );
}
