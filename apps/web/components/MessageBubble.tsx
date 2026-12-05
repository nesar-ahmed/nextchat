'use client';

import { Check } from 'lucide-react';
import type { ChatMessage } from '@nextchat/shared';
import { Avatar } from '@/components/Avatar';
import { cn, formatClock } from '@/lib/utils';

interface MessageBubbleProps {
  message: ChatMessage;
  own: boolean;
  showSender: boolean;
}

export function MessageBubble({ message, own, showSender }: MessageBubbleProps) {
  return (
    <div className={cn('mb-1 flex w-full items-end gap-2', own ? 'justify-end' : 'justify-start')}>
      {!own && (
        <span className="w-7 shrink-0">
          {showSender && (
            <Avatar name={message.sender.displayName} avatar={message.sender.avatar} size={28} />
          )}
        </span>
      )}

      <div
        className={cn(
          'max-w-[82%] rounded-2xl px-3 py-2 shadow-sm sm:max-w-[68%]',
          own
            ? 'rounded-br-md bg-chat-own text-slate-800 dark:bg-chat-darkOwn dark:text-slate-100'
            : 'rounded-bl-md bg-white text-slate-800 dark:bg-chat-darkOther dark:text-slate-100',
        )}
      >
        {showSender && (
          <p className="mb-0.5 text-[11px] font-semibold text-brand-600 dark:text-brand-400">
            {message.sender.displayName}
          </p>
        )}
        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
          {message.content}
        </p>
        <div
          className={cn(
            'mt-0.5 flex items-center justify-end gap-1 text-[10px]',
            own ? 'text-emerald-800/60 dark:text-emerald-100/60' : 'text-slate-400',
          )}
        >
          <span className="tabular-nums">{formatClock(message.createdAt)}</span>
          {own && <Check className="h-3.5 w-3.5" aria-label="Sent" />}
        </div>
      </div>
    </div>
  );
}
