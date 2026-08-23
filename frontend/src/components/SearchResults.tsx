'use client';

import React from 'react';
import { SearchResponse, SearchResultItem } from '@/types';
import { SearchResult } from './SearchResult';
import { Sparkles, Clock, Layers, AlertCircle } from 'lucide-react';

interface SearchResultsProps {
  response: SearchResponse | null;
  isLoading: boolean;
  onOpenFile: (filePath: string, startLine: number, endLine: number) => void;
}

export const SearchResults: React.FC<SearchResultsProps> = ({
  response,
  isLoading,
  onOpenFile,
}) => {
  if (isLoading) {
    return (
      <div className="space-y-4 py-8">
        <div className="flex items-center justify-center gap-3 text-zinc-400 text-sm">
          <Sparkles className="w-5 h-5 text-indigo-400 animate-spin" />
          <span>Searching codebase via local pgvector embeddings...</span>
        </div>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 rounded-xl bg-white/[0.02] border border-white/[0.05] animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!response) {
    return null;
  }

  if (response.results.length === 0) {
    return (
      <div className="py-12 text-center bg-[#0C0E15] border border-white/[0.06] rounded-xl p-8">
        <AlertCircle className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
        <h4 className="text-base font-semibold text-zinc-300">No matching code found</h4>
        <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
          Try rephrasing your search query or asking about different components in the codebase.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search Metadata Summary */}
      <div className="flex items-center justify-between px-1 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-zinc-200">Retrieved Results</span>
          <span className="text-zinc-600">•</span>
          <span className="font-mono text-indigo-400 font-semibold">{response.results.length} chunks</span>
        </div>

        <div className="flex items-center gap-3 text-zinc-500 font-mono text-[11px]">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-zinc-400" />
            {response.execution_time_ms} ms
          </span>
          <span>•</span>
          <span className="text-emerald-400 font-medium">Local Vector Search</span>
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-4">
        {response.results.map((result, idx) => (
          <SearchResult
            key={`${result.file_path}-${result.start_line}-${idx}`}
            result={result}
            rank={idx + 1}
            onOpenFile={onOpenFile}
          />
        ))}
      </div>
    </div>
  );
};
