'use client';

import type { ConversationSummary, User } from '@nextchat/shared';
import { ChevronDown, LogOut, Menu, MessageCircle, Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import { cn } from '@/lib/utils';

interface ChatHeaderProps {
  conversation: ConversationSummary | null;
  connected: boolean;
  online: number;
  me: User;
  dark: boolean;
  typingUser?: string | null;
  onToggleTheme: () => void;
  onLogout: () => void;
  onOpenSidebar: () => void;
}

export function ChatHeader({
  conversation,
  connected,
  online,
  me,
  dark,
  typingUser,
  onToggleTheme,
  onLogout,
  onOpenSidebar,
}: ChatHeaderProps) {
  const isGlobal = conversation?.type === 'global';
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent): void {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') setMenuOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  function signOut(): void {
    setMenuOpen(false);
    onLogout();
  }

  return (
    <header className="flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 dark:border-white/10 dark:bg-chat-darkPanel sm:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenSidebar}
          title="Show conversations"
          className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        {isGlobal || !conversation ? (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm">
            <MessageCircle className="h-5 w-5" />
          </span>
        ) : (
          <Avatar name={conversation.title} avatar={conversation.avatar} size={40} />
        )}

        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
            {conversation?.title ?? 'NextChat'}
          </p>
          <p className="flex items-center gap-1.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                connected ? 'bg-brand-500' : 'bg-amber-500',
              )}
            />
            {typingUser ? (
              <span className="truncate text-brand-600 dark:text-brand-300">
                {typingUser} is typing…
              </span>
            ) : connected ? (
              isGlobal ? (
                `${online} online`
              ) : (
                'Private conversation'
              )
            ) : (
              'Connecting…'
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="hidden items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300 sm:inline-flex">
          <span
            className={cn('h-1.5 w-1.5 rounded-full', connected ? 'bg-brand-500' : 'bg-amber-500')}
          />
          {connected ? 'Connected' : 'Offline'}
        </span>

        <button
          type="button"
          onClick={onToggleTheme}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100"
        >
          {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title="Account menu"
            className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2 transition hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
          >
            <Avatar name={me.displayName} avatar={me.avatar} size={28} />
            <span className="hidden max-w-[120px] truncate text-xs font-medium text-slate-700 sm:block dark:text-slate-200">
              {me.displayName}
            </span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 text-slate-400 transition-transform',
                menuOpen && 'rotate-180',
              )}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-white/10 dark:bg-chat-darkPanel"
            >
              <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/10">
                <Avatar name={me.displayName} avatar={me.avatar} size={40} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {me.displayName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    @{me.username}
                  </p>
                  {me.email && (
                    <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                      {me.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={signOut}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
