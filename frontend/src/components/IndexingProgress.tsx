'use client';

import React from 'react';
import { CheckCircle2, Loader2, Circle, AlertCircle, Sparkles } from 'lucide-react';
import { Repository } from '@/types';

interface IndexingProgressProps {
  repository: Repository;
  isIndexing: boolean;
  onProceedToSearch?: () => void;
}

export const IndexingProgress: React.FC<IndexingProgressProps> = ({
  repository,
  isIndexing,
  onProceedToSearch,
}) => {
  const { status, file_count, line_count, chunk_count, error_message } = repository;

  // Determine stage based on repository status
  const getStepState = (stepKey: string) => {
    if (status === 'failed') return 'error';

    const stages = ['uploaded', 'scanning', 'chunking', 'embedding', 'indexed'];
    const currentIdx = stages.indexOf(status);

    switch (stepKey) {
      case 'extracted':
        return currentIdx >= 0 ? 'completed' : 'pending';
      case 'discovered':
        return currentIdx >= 1 ? (currentIdx > 1 ? 'completed' : 'in_progress') : 'pending';
      case 'selected':
        return currentIdx >= 1 ? (currentIdx > 1 ? 'completed' : 'in_progress') : 'pending';
      case 'chunked':
        return currentIdx >= 2 ? (currentIdx > 2 ? 'completed' : 'in_progress') : 'pending';
      case 'embedding':
        return currentIdx >= 3 ? (currentIdx > 3 ? 'completed' : 'in_progress') : 'pending';
      case 'ready':
        return currentIdx === 4 ? 'completed' : 'pending';
      default:
        return 'pending';
    }
  };

  const steps = [
    {
      id: 'extracted',
      label: 'Repository archive extracted',
      countText: `${repository.name}.zip`,
    },
    {
      id: 'discovered',
      label: 'Files scanned & filtered',
      countText: `${file_count || 0} source files`,
    },
    {
      id: 'chunked',
      label: 'Code chunking completed',
      countText: `${chunk_count || 0} chunks (${(line_count || 0).toLocaleString()} lines)`,
    },
    {
      id: 'embedding',
      label: 'Local embeddings generated',
      countText: 'all-MiniLM-L6-v2 (CPU)',
    },
    {
      id: 'ready',
      label: 'pgvector semantic index ready',
      countText: status === 'indexed' ? 'Indexed & Searchable' : 'Pending',
    },
  ];

  return (
    <div className="bg-[#0D0F17] border border-white/[0.08] rounded-xl p-6 shadow-xl max-w-xl mx-auto">
      <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-5">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <span>Repository Ingestion Pipeline</span>
            {isIndexing && <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">Real-time local vector embedding & chunking</p>
        </div>
        <span
          className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
            status === 'indexed'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : status === 'failed'
              ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
              : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300 animate-pulse'
          }`}
        >
          {status.toUpperCase()}
        </span>
      </div>

      {error_message && (
        <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
          <span>{error_message}</span>
        </div>
      )}

      <div className="space-y-3.5 font-mono text-xs">
        {steps.map((step) => {
          const state = getStepState(step.id);
          return (
            <div
              key={step.id}
              className={`flex items-center justify-between p-2.5 rounded-lg transition-colors ${
                state === 'in_progress'
                  ? 'bg-indigo-950/30 border border-indigo-500/30 text-indigo-200'
                  : state === 'completed'
                  ? 'bg-white/[0.02] text-zinc-300'
                  : 'text-zinc-500'
              }`}
            >
              <div className="flex items-center gap-3">
                {state === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                {state === 'in_progress' && <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />}
                {state === 'pending' && <Circle className="w-4 h-4 text-zinc-600 shrink-0" />}
                {state === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                <span className="font-sans font-medium">{step.label}</span>
              </div>
              <span className="text-[11px] text-zinc-400 font-mono">{step.countText}</span>
            </div>
          );
        })}
      </div>

      {status === 'indexed' && onProceedToSearch && (
        <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-end">
          <button
            onClick={onProceedToSearch}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Launch Code Search</span>
          </button>
        </div>
      )}
    </div>
  );
};
