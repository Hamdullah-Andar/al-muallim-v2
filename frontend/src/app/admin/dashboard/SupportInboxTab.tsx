'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateSupportMessageStatusAdmin } from './actions';

interface SupportInboxTabProps {
  messages: any[];
  onFeedback: (msg: string) => void;
}

export default function SupportInboxTab({ messages, onFeedback }: SupportInboxTabProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [isPending, startTransition] = useTransition();

  const filtered = messages.filter((m) =>
    filter === 'all' ? true : m.status === filter
  );

  const handleToggleStatus = (id: string, nextStatus: 'open' | 'resolved') => {
    startTransition(async () => {
      try {
        await updateSupportMessageStatusAdmin(id, nextStatus);
        onFeedback(
          nextStatus === 'resolved'
            ? 'Support request marked as resolved.'
            : 'Support request reopened.'
        );
        router.refresh();
      } catch (err: any) {
        onFeedback(err.message || 'Failed to update status.');
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'open', 'resolved'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
                filter === f
                  ? 'bg-[#092B2B] text-white'
                  : 'bg-white dark:bg-black/40 text-gray-600 dark:text-gray-300 border border-black/5'
              }`}
            >
              {f} (
              {f === 'all'
                ? messages.length
                : messages.filter((m) => m.status === f).length}
              )
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-black/40 p-10 rounded-2xl border border-black/5 dark:border-white/10 text-center text-sm text-gray-500">
          No support messages found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((msg) => (
            <div
              key={msg.id}
              className="bg-white dark:bg-black/40 p-5 rounded-2xl border border-black/5 dark:border-white/10 shadow-sm flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                      msg.status === 'resolved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {msg.status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-sky-50 text-sky-700">
                    {msg.senderRole}
                  </span>
                  <span className="text-xs font-bold text-[#092B2B] dark:text-white">
                    {msg.senderName}
                  </span>
                  <span className="text-xs text-gray-400">({msg.senderEmail})</span>
                  <span className="text-xs text-gray-400">
                    • {new Date(msg.createdAt).toLocaleString()}
                  </span>
                </div>
                <h4 className="text-base font-extrabold text-[#092B2B] dark:text-white">
                  {msg.subject}
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">
                  {msg.message}
                </p>
              </div>

              <div className="shrink-0">
                {msg.status === 'open' ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleStatus(msg.id, 'resolved')}
                    className="px-4 py-2 rounded-xl bg-[#0a6c4c] hover:bg-[#08553c] text-white text-xs font-bold transition-all disabled:opacity-50"
                  >
                    Mark Resolved
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleStatus(msg.id, 'open')}
                    className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition-all disabled:opacity-50"
                  >
                    Reopen
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
