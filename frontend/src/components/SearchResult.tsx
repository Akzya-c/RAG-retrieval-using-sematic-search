'use client';

import React, { useState } from 'react';
import { Copy, Check, ExternalLink, FileCode } from 'lucide-react';
import { SearchResultItem } from '@/types';

interface SearchResultProps {
  result: SearchResultItem;
  rank: number;
  onOpenFile: (filePath: string, startLine: number, endLine: number) => void;
}

export const SearchResult: React.FC<SearchResultProps> = ({
  result,
  rank,
  onOpenFile,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(result.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedRank = rank < 10 ? `#0${rank}` : `#${rank}`;
  const similarityPct = Math.round(result.similarity * 100);

  return (
    <div className="bg-[#0C0E15] border border-white/[0.08] hover:border-indigo-500/40 rounded-xl overflow-hidden shadow-lg transition-all hover:shadow-indigo-500/5 group">
      {/* Header Info Bar */}
      <div className="bg-[#10121B] px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2.5 truncate">
          <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
            {formattedRank}
          </span>
          <span className="font-mono text-xs font-semibold text-zinc-200 truncate">
            {result.file_path}
          </span>
          <span className="text-[11px] font-mono text-zinc-400 bg-white/[0.03] px-2 py-0.5 rounded">
            Lines {result.start_line}–{result.end_line}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Similarity score indicator */}
          <div className="flex items-center gap-1.5" title={`Cosine Similarity: ${result.similarity}`}>
            <span className="text-[11px] text-zinc-400 font-mono">Similarity</span>
            <span className="text-xs font-bold font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              {result.similarity.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handleCopy}
              className="p-1.5 text-zinc-400 hover:text-white rounded hover:bg-white/[0.06] transition-colors"
              title="Copy snippet"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={() => onOpenFile(result.file_path, result.start_line, result.end_line)}
              className="flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 px-2.5 py-1 rounded-md transition-all"
            >
              <span>Open File</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Code Snippet */}
      <div className="p-4 bg-[#08090D] overflow-x-auto">
        <pre className="font-mono text-xs text-zinc-300 leading-relaxed whitespace-pre">
          <code>{result.content.trim()}</code>
        </pre>
      </div>
    </div>
  );
};
