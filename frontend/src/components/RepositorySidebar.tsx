'use client';

import React, { useState } from 'react';
import { 
  FolderTree, 
  BarChart3, 
  History, 
  Search, 
  Layers 
} from 'lucide-react';
import { Repository, FileTreeNode, SearchHistoryItem } from '@/types';
import { FileExplorer } from './FileExplorer';
import { RepositoryStats } from './RepositoryStats';

interface RepositorySidebarProps {
  repository: Repository;
  fileTree: FileTreeNode[];
  selectedFilePath: string | null;
  onSelectFile: (filePath: string) => void;
  searchHistory: SearchHistoryItem[];
  onSelectHistoryQuery: (query: string) => void;
}

export const RepositorySidebar: React.FC<RepositorySidebarProps> = ({
  repository,
  fileTree,
  selectedFilePath,
  onSelectFile,
  searchHistory,
  onSelectHistoryQuery,
}) => {
  const [activeTab, setActiveTab] = useState<'files' | 'stats' | 'history'>('files');

  return (
    <aside className="w-80 h-full border-r border-white/[0.06] bg-[#090A0F] flex flex-col shrink-0">
      {/* Sidebar Tabs */}
      <div className="h-10 border-b border-white/[0.06] bg-[#0C0E14] grid grid-cols-3 text-xs font-medium shrink-0">
        <button
          onClick={() => setActiveTab('files')}
          className={`flex items-center justify-center gap-1.5 transition-colors border-r border-white/[0.04] ${
            activeTab === 'files'
              ? 'text-indigo-400 bg-white/[0.02] border-b-2 border-b-indigo-500 font-semibold'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <FolderTree className="w-3.5 h-3.5" />
          <span>Files</span>
        </button>

        <button
          onClick={() => setActiveTab('stats')}
          className={`flex items-center justify-center gap-1.5 transition-colors border-r border-white/[0.04] ${
            activeTab === 'stats'
              ? 'text-indigo-400 bg-white/[0.02] border-b-2 border-b-indigo-500 font-semibold'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Stats</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'history'
              ? 'text-indigo-400 bg-white/[0.02] border-b-2 border-b-indigo-500 font-semibold'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>History</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'files' && (
          <FileExplorer
            tree={fileTree}
            selectedFilePath={selectedFilePath}
            onSelectFile={onSelectFile}
          />
        )}

        {activeTab === 'stats' && (
          <RepositoryStats repository={repository} />
        )}

        {activeTab === 'history' && (
          <div className="p-3 space-y-2">
            <span className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase block mb-2 px-1">
              Recent Searches ({searchHistory.length})
            </span>
            {searchHistory.length === 0 ? (
              <p className="text-xs text-zinc-500 px-2 py-6 text-center">No searches performed yet.</p>
            ) : (
              searchHistory.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onSelectHistoryQuery(item.query)}
                  className="w-full text-left p-2 rounded-lg bg-white/[0.02] hover:bg-indigo-500/[0.08] border border-white/[0.04] hover:border-indigo-500/30 transition-colors text-xs text-zinc-300 group"
                >
                  <div className="flex items-start gap-2">
                    <Search className="w-3.5 h-3.5 text-zinc-500 group-hover:text-indigo-400 mt-0.5 shrink-0" />
                    <span className="truncate group-hover:text-white">{item.query}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 mt-1 pl-5 font-mono">
                    <span>{item.results_count} results</span>
                    <span>{new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
