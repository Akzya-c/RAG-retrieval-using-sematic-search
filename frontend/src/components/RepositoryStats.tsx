'use client';

import React from 'react';
import { Files, AlignLeft, Layers, Code2, Database } from 'lucide-react';
import { Repository } from '@/types';

interface RepositoryStatsProps {
  repository: Repository;
}

const LANGUAGE_COLORS: Record<string, string> = {
  python: '#3572A5',
  typescript: '#3178C6',
  javascript: '#F7DF1E',
  markdown: '#083fa1',
  json: '#292929',
  yaml: '#CB171E',
  cpp: '#F34B7D',
  c: '#555555',
  go: '#00ADD8',
  rust: '#DEA584',
  java: '#B07219',
  sql: '#E38C00',
  plaintext: '#6B7280',
};

export const RepositoryStats: React.FC<RepositoryStatsProps> = ({ repository }) => {
  const stats = repository.language_stats || {};
  const totalFiles = Object.values(stats).reduce((a, b) => a + b, 0) || repository.file_count || 1;

  const sortedLanguages = Object.entries(stats).sort((a, b) => b[1] - a[1]);

  return (
    <div className="p-4 space-y-4">
      {/* Metric Badges */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] mb-0.5">
            <Files className="w-3 h-3 text-zinc-400" />
            <span>Files</span>
          </div>
          <span className="font-mono text-sm font-bold text-zinc-200">
            {repository.file_count}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] mb-0.5">
            <AlignLeft className="w-3 h-3 text-zinc-400" />
            <span>Lines</span>
          </div>
          <span className="font-mono text-sm font-bold text-zinc-200">
            {repository.line_count.toLocaleString()}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] mb-0.5">
            <Layers className="w-3 h-3 text-zinc-400" />
            <span>Chunks</span>
          </div>
          <span className="font-mono text-sm font-bold text-indigo-400">
            {repository.chunk_count.toLocaleString()}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
          <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] mb-0.5">
            <Database className="w-3 h-3 text-zinc-400" />
            <span>Status</span>
          </div>
          <span className="font-mono text-xs font-bold text-emerald-400 capitalize">
            {repository.status}
          </span>
        </div>
      </div>

      {/* Language Distribution */}
      {sortedLanguages.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-white/[0.06]">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-medium flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-zinc-500" />
              Languages ({sortedLanguages.length})
            </span>
          </div>

          {/* Bar indicator */}
          <div className="h-1.5 w-full rounded-full bg-white/[0.05] overflow-hidden flex">
            {sortedLanguages.map(([lang, count]) => {
              const pct = Math.max(2, Math.round((count / totalFiles) * 100));
              const color = LANGUAGE_COLORS[lang] || '#6366f1';
              return (
                <div
                  key={lang}
                  style={{ width: `${pct}%`, backgroundColor: color }}
                  title={`${lang}: ${count} files (${pct}%)`}
                />
              );
            })}
          </div>

          {/* Language legend list */}
          <div className="space-y-1 pt-1 max-h-32 overflow-y-auto">
            {sortedLanguages.map(([lang, count]) => {
              const pct = Math.round((count / totalFiles) * 100);
              const color = LANGUAGE_COLORS[lang] || '#6366f1';
              return (
                <div key={lang} className="flex items-center justify-between text-[11px] text-zinc-400">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                    <span className="capitalize font-mono">{lang}</span>
                  </div>
                  <span className="font-mono text-zinc-500">{pct}% ({count})</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
