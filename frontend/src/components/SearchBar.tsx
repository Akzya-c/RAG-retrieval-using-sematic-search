'use client';

import React, { useState } from 'react';
import { Search, Sparkles, Loader2, SlidersHorizontal } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string, topK: number) => void;
  isLoading: boolean;
  activeQuery?: string;
}

const EXAMPLE_QUERIES = [
  'Where is authentication handled?',
  'Where is the database connection created?',
  'How are API requests validated?',
  'Where are users created?',
  'Where is error handling implemented?',
];

export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  isLoading,
  activeQuery = '',
}) => {
  const [query, setQuery] = useState(activeQuery);
  const [topK, setTopK] = useState(5);
  const [showSettings, setShowSettings] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim(), topK);
    }
  };

  const handleExampleClick = (example: string) => {
    setQuery(example);
    onSearch(example, topK);
  };

  return (
    <div className="w-full space-y-3">
      <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
            ) : (
              <Search className="w-4 h-4 text-zinc-400" />
            )}
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search codebase by meaning (e.g., "Where is authentication handled?")...'
            className="w-full bg-[#0E1017] border border-white/[0.1] focus:border-indigo-500 rounded-xl pl-10 pr-24 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 shadow-inner"
          />

          <div className="absolute inset-y-0 right-0 pr-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                showSettings
                  ? 'bg-indigo-600/20 text-indigo-300'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]'
              }`}
              title="Retrieval Settings"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-medium rounded-lg shadow-sm transition-all"
            >
              Search
            </button>
          </div>
        </div>
      </form>

      {/* Top-K configuration toggle */}
      {showSettings && (
        <div className="p-3 bg-[#0B0D13] border border-white/[0.08] rounded-xl flex items-center justify-between text-xs text-zinc-400 animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-300">Top-K Retrieval:</span>
            <span className="text-zinc-500">Number of nearest semantic code chunks</span>
          </div>
          <div className="flex items-center gap-2">
            {[3, 5, 10, 15].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setTopK(val)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                  topK === val
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Example queries */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <span className="text-[11px] text-zinc-500 font-medium mr-1 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-indigo-400" />
          Try:
        </span>
        {EXAMPLE_QUERIES.map((example, i) => (
          <button
            key={i}
            onClick={() => handleExampleClick(example)}
            className="text-[11px] text-zinc-400 hover:text-indigo-300 bg-white/[0.02] hover:bg-indigo-500/[0.08] border border-white/[0.05] hover:border-indigo-500/30 rounded-md px-2.5 py-1 transition-all truncate max-w-xs text-left"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
};
