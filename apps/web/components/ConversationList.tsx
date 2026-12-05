import type { ConversationSummary } from '@nextchat/shared';
import { MessageCircle, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/Avatar';
import { cn, formatListTime } from '@/lib/utils';

interface ConversationListProps {
  conversations: ConversationSummary[];
  activeId: string | null;
  meId: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onCloseMobile?: () => void;
}

function preview(conversation: ConversationSummary, meId: string): string {
  const message = conversation.lastMessage;
  if (!message) {
    return conversation.type === 'global' ? 'Say hello to everyone' : 'Start the conversation';
  }

  const prefix = message.sender.id === meId ? 'You: ' : '';
  return `${prefix}${message.content}`;
}

export function ConversationList({
  conversations,
  activeId,
  meId,
  onSelect,
  onNewChat,
  onCloseMobile,
}: ConversationListProps) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const visibleConversations = term
    ? conversations.filter(
        (conversation) =>
          conversation.title.toLowerCase().includes(term) ||
          conversation.participant?.username.toLowerCase().includes(term),
      )
    : conversations;

  return (
    <div className="flex h-full flex-col bg-white dark:bg-chat-darkPanel">
      <div className="flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 dark:border-white/10">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm">
            <MessageCircle className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Messages</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Your conversations</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onNewChat}
            title="Start a new conversation"
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-brand-300"
          >
            <Plus className="h-5 w-5" />
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              title="Close conversations"
              className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <div className="border-b border-slate-200 px-3 py-2.5 dark:border-white/10">
        <label className="relative block">
          <span className="sr-only">Search conversations</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:focus:border-brand-500 dark:focus:bg-white/10 dark:focus:ring-brand-500/20"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin p-2">
        {visibleConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <MessageCircle className="h-8 w-8 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
              {query ? 'No conversations found' : 'No conversations yet'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {query ? 'Try another name or username.' : 'Start a new chat to get going.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {visibleConversations.map((conversation) => {
              const active = conversation.id === activeId;
              const lastActivity = conversation.lastMessage?.createdAt ?? conversation.updatedAt;

              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(conversation.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition',
                      active
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200'
                        : 'hover:bg-slate-50 dark:hover:bg-white/5',
                    )}
                  >
                    {conversation.type === 'global' ? (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm">
                        <MessageCircle className="h-5 w-5" />
                      </span>
                    ) : (
                      <Avatar name={conversation.title} avatar={conversation.avatar} size={40} />
                    )}

                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold">{conversation.title}</span>
                        <span className="shrink-0 text-[10px] font-medium text-slate-400">
                          {formatListTime(lastActivity)}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'truncate text-xs',
                            conversation.unreadCount > 0
                              ? 'font-medium text-slate-700 dark:text-slate-200'
                              : 'text-slate-500 dark:text-slate-400',
                          )}
                        >
                          {preview(conversation, meId)}
                        </span>
                        {conversation.unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[10px] font-bold text-white">
                            {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="border-t border-slate-200 px-4 py-3 text-[10px] text-slate-400 dark:border-white/10 dark:text-slate-500">
        Select a conversation to start chatting.
      </p>
    </div>
  );
}
