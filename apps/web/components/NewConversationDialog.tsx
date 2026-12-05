'use client';

import type { ConversationSummary, User } from '@nextchat/shared';
import { ArrowRight, Loader2, MessageCircle, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import { api } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils';

interface NewConversationDialogProps {
  open: boolean;
  currentUserId: string;
  onClose: () => void;
  onCreated: (conversation: ConversationSummary) => void;
}

export function NewConversationDialog({
  open,
  currentUserId,
  onClose,
  onCreated,
}: NewConversationDialogProps) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creatingId, setCreatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    setQuery('');
    setUsers([]);
    setError(null);
    setCreatingId(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        const results = await api.searchUsers(query);
        if (!cancelled) {
          setUsers(results.filter((user) => user.id !== currentUserId));
        }
      } catch (caught) {
        if (!cancelled) setError(getErrorMessage(caught));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentUserId, open, query]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, open]);

  async function startConversation(user: User): Promise<void> {
    if (creatingId) return;

    setCreatingId(user.id);
    setError(null);

    try {
      const conversation = await api.createDirectConversation(user.id);
      onCreated(conversation);
      onClose();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setCreatingId(null);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-8 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-conversation-title"
      onMouseDown={onClose}
    >
      <div
        className="flex max-h-[min(80vh,640px)] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-chat-darkPanel"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-white/10">
          <div>
            <h2
              id="new-conversation-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              New conversation
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Choose someone to start a private chat.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/5 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-slate-200 px-5 py-3 dark:border-white/10">
          <label className="relative block">
            <span className="sr-only">Search people</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or username"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:focus:border-brand-500 dark:focus:bg-white/10 dark:focus:ring-brand-500/20"
            />
          </label>
        </div>

        {error && (
          <p className="mx-5 mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto p-2 scrollbar-thin">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Looking for people…
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <MessageCircle className="h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                No people found
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try another name or username.
              </p>
            </div>
          ) : (
            <ul className="space-y-1">
              {users.map((user) => {
                const busy = creatingId === user.id;

                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() => void startConversation(user)}
                      disabled={Boolean(creatingId)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-white/5"
                    >
                      <Avatar name={user.displayName} avatar={user.avatar} size={38} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {user.displayName}
                        </span>
                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                          @{user.username}
                        </span>
                      </span>
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                      ) : (
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
