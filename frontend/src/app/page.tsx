'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { RepositoryUpload } from '@/components/RepositoryUpload';
import { api } from '@/lib/api';
import { Repository } from '@/types';
import { 
  Cpu, 
  Database, 
  Search, 
  Sparkles, 
  Layers, 
  ArrowRight, 
  Code2, 
  ShieldCheck, 
  Zap, 
  FileCode,
  FolderGit2
} from 'lucide-react';
import Link from 'next/link';

export default function LandingPage() {
  const router = useRouter();
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(true);

  const fetchRepositories = async () => {
    try {
      const list = await api.listRepositories();
      setRepositories(list);
    } catch (err) {
      console.error('Failed to list repositories:', err);
    } finally {
      setIsLoadingRepos(false);
    }
  };

  useEffect(() => {
    fetchRepositories();
  }, []);

  const handleRepositoryReady = (repo: Repository) => {
    router.push(`/workspace/${repo.id}`);
  };

  const handleTryDemo = async () => {
    try {
      const demo = await api.createDemoRepository();
      router.push(`/workspace/${demo.id}`);
    } catch (err) {
      console.error('Failed to launch demo:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#08090D] flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      <Navbar />

      <main className="flex-1 flex flex-col items-center">
        {/* HERO SECTION */}
        <section className="w-full max-w-5xl px-6 pt-20 pb-16 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold shadow-inner">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Zero-API Semantic Code Retrieval Engine</span>
          </div>

          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.1]">
            Search your codebase <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-indigo-300 to-cyan-300">
              by meaning.
            </span>
          </h1>

          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed font-normal">
            Turn any repository into a searchable knowledge base using local embeddings and semantic retrieval. 100% private, runs entirely on local CPU.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <a
              href="#analyze"
              className="flex items-center gap-2 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-xl shadow-indigo-600/25 transition-all hover:scale-[1.02]"
            >
              <span>Analyze Repository</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <button
              onClick={handleTryDemo}
              className="flex items-center gap-2 px-6 py-3.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-white text-sm font-semibold rounded-xl transition-all hover:scale-[1.02]"
            >
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>Try Demo</span>
            </button>
          </div>
        </section>

        {/* VISUAL RETRIEVAL PIPELINE */}
        <section className="w-full max-w-5xl px-6 py-12">
          <div className="p-8 rounded-2xl bg-[#0C0E15] border border-white/[0.08] shadow-2xl relative overflow-hidden">
            <div className="text-center mb-8">
              <h3 className="text-xs font-bold uppercase tracking-widest text-indigo-400 mb-1">Architecture</h3>
              <p className="text-xl font-bold text-white">Local Semantic Retrieval Pipeline</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 relative z-10">
              {[
                { title: 'Repository', desc: 'Source Code ZIP', icon: FolderGit2, color: 'text-zinc-300' },
                { title: 'Code Chunks', desc: '100-line overlap', icon: Layers, color: 'text-blue-400' },
                { title: 'Local Embeddings', desc: 'all-MiniLM-L6-v2', icon: Cpu, color: 'text-indigo-400' },
                { title: 'pgvector', desc: 'PostgreSQL Vectors', icon: Database, color: 'text-cyan-400' },
                { title: 'Semantic Search', desc: 'Cosine Distance', icon: Search, color: 'text-emerald-400' },
                { title: 'Relevant Code', desc: 'Ranked Citations', icon: Code2, color: 'text-amber-400' },
              ].map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="flex flex-col items-center p-4 rounded-xl bg-white/[0.02] border border-white/[0.05] text-center group hover:bg-white/[0.04] transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                      <Icon className={`w-5 h-5 ${step.color}`} />
                    </div>
                    <span className="text-xs font-semibold text-white mb-0.5">{step.title}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">{step.desc}</span>
                  </div>
                );
              })}
            </div>

            {/* Zero API Badge Footer */}
            <div className="mt-8 pt-6 border-t border-white/[0.06] flex flex-wrap items-center justify-between text-xs text-zinc-400 gap-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Zero external API calls. No OpenAI, Gemini, or third-party cloud dependencies.</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500">
                <Zap className="w-3.5 h-3.5 text-yellow-400" />
                <span>CPU-Optimized Inference</span>
              </div>
            </div>
          </div>
        </section>

        {/* UPLOAD & ANALYZE SECTION */}
        <section id="analyze" className="w-full max-w-5xl px-6 py-12 scroll-mt-20">
          <div className="text-center mb-8 space-y-2">
            <h2 className="text-3xl font-bold text-white tracking-tight">Analyze Repository</h2>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              Upload a ZIP file containing your source code to index and search.
            </p>
          </div>

          <RepositoryUpload onRepositoryReady={handleRepositoryReady} />
        </section>

        {/* PREVIOUS REPOSITORIES SECTION */}
        {repositories.length > 0 && (
          <section className="w-full max-w-5xl px-6 py-12 border-t border-white/[0.06]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-white">Indexed Repositories</h3>
                <p className="text-xs text-zinc-400">Select any previously indexed repository to search</p>
              </div>
              <span className="text-xs text-zinc-500 font-mono">{repositories.length} total</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {repositories.map((repo) => (
                <Link
                  key={repo.id}
                  href={`/workspace/${repo.id}`}
                  className="p-4 rounded-xl bg-[#0C0E15] border border-white/[0.08] hover:border-indigo-500/40 hover:bg-[#0E1019] transition-all group shadow-md"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                        <FolderGit2 className="w-4 h-4" />
                      </div>
                      <span className="font-semibold text-sm text-white group-hover:text-indigo-300 transition-colors truncate max-w-[160px]">
                        {repo.name}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded capitalize ${
                        repo.status === 'indexed'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                      }`}
                    >
                      {repo.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono text-zinc-400 pt-2 border-t border-white/[0.04]">
                    <div>
                      <span className="text-zinc-600 block text-[10px]">Files</span>
                      <span className="text-zinc-200 font-bold">{repo.file_count}</span>
                    </div>
                    <div>
                      <span className="text-zinc-600 block text-[10px]">Lines</span>
                      <span className="text-zinc-200 font-bold">{repo.line_count.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-zinc-600 block text-[10px]">Chunks</span>
                      <span className="text-indigo-400 font-bold">{repo.chunk_count}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.06] bg-[#07080B] py-8 text-center text-xs text-zinc-500">
        <p>RepoMind — Zero-API Local Semantic Code Retrieval Engine</p>
        <p className="text-[11px] text-zinc-600 mt-1">
          Built with Next.js, FastAPI, Sentence Transformers, and pgvector
        </p>
      </footer>
    </div>
  );
}
