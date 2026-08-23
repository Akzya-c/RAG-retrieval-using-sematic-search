'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { RepositorySidebar } from '@/components/RepositorySidebar';
import { CodeViewer } from '@/components/CodeViewer';
import { SearchBar } from '@/components/SearchBar';
import { SearchResults } from '@/components/SearchResults';
import { IndexingProgress } from '@/components/IndexingProgress';
import { api } from '@/lib/api';
import { 
  Repository, 
  FileTreeNode, 
  FileContent, 
  SearchResponse, 
  SearchHistoryItem,
  HighlightRange 
} from '@/types';
import { Loader2, Sparkles, ArrowLeft, Terminal, LayoutGrid } from 'lucide-react';
import Link from 'next/link';

export default function WorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const repoId = params.id as string;

  const [repository, setRepository] = useState<Repository | null>(null);
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([]);
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<FileContent | null>(null);
  const [highlightRange, setHighlightRange] = useState<HighlightRange | null>(null);
  
  const [searchResponse, setSearchResponse] = useState<SearchResponse | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [activeQuery, setActiveQuery] = useState('');

  // Initial load of repository and files
  const loadRepoData = useCallback(async () => {
    if (!repoId) return;
    try {
      const repo = await api.getRepository(repoId);
      setRepository(repo);

      if (repo.status === 'indexed') {
        const tree = await api.getFileTree(repoId);
        setFileTree(tree);

        const history = await api.getSearchHistory(repoId);
        setSearchHistory(history);

        // Auto-select first file in tree if none selected
        if (tree.length > 0) {
          const findFirstFile = (nodes: FileTreeNode[]): string | null => {
            for (const node of nodes) {
              if (node.type === 'file') return node.path;
              if (node.children) {
                const nested = findFirstFile(node.children);
                if (nested) return nested;
              }
            }
            return null;
          };
          const first = findFirstFile(tree);
          if (first) {
            setSelectedFilePath(first);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load workspace data:', err);
    }
  }, [repoId]);

  useEffect(() => {
    loadRepoData();
  }, [loadRepoData]);

  // Load content when selectedFilePath changes
  useEffect(() => {
    if (!repoId || !selectedFilePath) return;
    setIsLoadingFile(true);
    api.getFileContent(repoId, selectedFilePath)
      .then((content) => setFileContent(content))
      .catch((err) => console.error('Failed to load file content:', err))
      .finally(() => setIsLoadingFile(false));
  }, [repoId, selectedFilePath]);

  // Handle Search Execution
  const handleSearch = async (query: string, topK: number = 5) => {
    if (!repoId || !query.trim()) return;
    setIsSearching(true);
    setActiveQuery(query);
    try {
      const resp = await api.searchRepository(repoId, query, topK);
      setSearchResponse(resp);
      // Refresh history
      const history = await api.getSearchHistory(repoId);
      setSearchHistory(history);
    } catch (err: any) {
      console.error('Search failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle Opening File from Citation
  const handleOpenFileFromCitation = (filePath: string, startLine: number, endLine: number) => {
    setSelectedFilePath(filePath);
    setHighlightRange({
      filePath,
      startLine,
      endLine,
    });
  };

  if (!repository) {
    return (
      <div className="min-h-screen bg-[#08090D] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center gap-3 text-zinc-400">
          <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
          <span>Loading repository workspace...</span>
        </div>
      </div>
    );
  }

  // If repository is not indexed yet, show indexing screen
  if (repository.status !== 'indexed') {
    return (
      <div className="min-h-screen bg-[#08090D] flex flex-col">
        <Navbar activeRepoName={repository.name} />
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="w-full max-w-xl space-y-6">
            <IndexingProgress
              repository={repository}
              isIndexing={repository.status === 'scanning' || repository.status === 'chunking' || repository.status === 'embedding'}
              onProceedToSearch={() => loadRepoData()}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#08090D] flex flex-col overflow-hidden">
      <Navbar activeRepoName={repository.name} />

      {/* Main Workspace 3-Pane Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Pane: Repository Sidebar (Files, Stats, History) */}
        <RepositorySidebar
          repository={repository}
          fileTree={fileTree}
          selectedFilePath={selectedFilePath}
          onSelectFile={(path) => {
            setSelectedFilePath(path);
            setHighlightRange(null); // Clear citation highlight when manually browsing
          }}
          searchHistory={searchHistory}
          onSelectHistoryQuery={(q) => handleSearch(q)}
        />

        {/* Center Pane: VS Code Style Code Viewer */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#090A0F]">
          {isLoadingFile ? (
            <div className="h-full flex items-center justify-center gap-2 text-zinc-500 text-xs font-mono">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              <span>Loading source code...</span>
            </div>
          ) : (
            <CodeViewer
              file={fileContent}
              highlightRange={highlightRange}
            />
          )}
        </main>

        {/* Right Pane: Search Interface & Ranked Retrieved Results */}
        <section className="w-[480px] border-l border-white/[0.06] bg-[#0A0C12] flex flex-col shrink-0 overflow-hidden">
          {/* Search Header */}
          <div className="p-4 border-b border-white/[0.06] bg-[#0C0E15] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Semantic Code Search</h3>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">Zero-API pgvector</span>
            </div>

            <SearchBar
              onSearch={handleSearch}
              isLoading={isSearching}
              activeQuery={activeQuery}
            />
          </div>

          {/* Results List */}
          <div className="flex-1 overflow-y-auto p-4">
            <SearchResults
              response={searchResponse}
              isLoading={isSearching}
              onOpenFile={handleOpenFileFromCitation}
            />

            {!searchResponse && !isSearching && (
              <div className="py-16 text-center text-zinc-500 space-y-3">
                <Sparkles className="w-8 h-8 text-zinc-700 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-zinc-400">Ready to search</p>
                  <p className="text-xs text-zinc-600 max-w-xs mx-auto">
                    Type a question like &quot;Where is authentication handled?&quot; or choose a suggestion above.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
