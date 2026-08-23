'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cpu, Database, Sparkles, FolderGit2, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';

export const Navbar: React.FC<{ activeRepoName?: string }> = ({ activeRepoName }) => {
  const [health, setHealth] = useState<{ status: string; database: string } | null>(null);

  useEffect(() => {
    api.checkHealth()
      .then((data) => setHealth({ status: data.status, database: data.database }))
      .catch(() => setHealth(null));
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#090A0F]/80 backdrop-blur-md px-6 py-3.5 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-base tracking-tight">RepoMind</span>
              <span className="text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Zero API
              </span>
            </div>
            <span className="text-[11px] text-zinc-400 hidden sm:inline">Semantic Code Retrieval</span>
          </div>
        </Link>

        {activeRepoName && (
          <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-md bg-white/[0.03] border border-white/[0.06] text-xs text-zinc-300">
            <FolderGit2 className="w-3.5 h-3.5 text-indigo-400" />
            <span className="font-medium text-zinc-200">{activeRepoName}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* Backend status tag */}
        <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-medium">Local CPU Embeddings Active</span>
        </div>

        <Link
          href="/#analyze"
          className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white px-3 py-1.5 rounded-md hover:bg-white/[0.05] transition-colors"
        >
          Analyze Repo
        </Link>

        <Link
          href="/#demo"
          className="flex items-center gap-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 rounded-lg shadow-sm shadow-indigo-600/30 transition-all hover:scale-[1.02]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Try Demo</span>
        </Link>
      </div>
    </header>
  );
};
