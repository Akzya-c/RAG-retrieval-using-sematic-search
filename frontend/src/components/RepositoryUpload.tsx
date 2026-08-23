'use client';

import React, { useState, useRef } from 'react';
import { UploadCloud, FileArchive, Sparkles, Loader2, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';
import { Repository } from '@/types';

interface RepositoryUploadProps {
  onRepositoryReady: (repo: Repository) => void;
}

export const RepositoryUpload: React.FC<RepositoryUploadProps> = ({ onRepositoryReady }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedRepo, setUploadedRepo] = useState<Repository | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file.name.endsWith('.zip')) {
      setError('Please upload a valid .zip repository archive.');
      return;
    }

    setError(null);
    setSelectedFile(file);
    setIsUploading(true);

    try {
      const repo = await api.uploadRepositoryZip(file);
      setUploadedRepo(repo);
    } catch (err: any) {
      setError(err.message || 'Failed to upload repository archive');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleStartIndexing = async () => {
    if (!uploadedRepo) return;
    setIsUploading(true);
    setError(null);

    try {
      const indexed = await api.indexRepository(uploadedRepo.id);
      onRepositoryReady(indexed);
    } catch (err: any) {
      setError(err.message || 'Indexing failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleLoadDemo = async () => {
    setIsUploading(true);
    setError(null);
    try {
      const demoRepo = await api.createDemoRepository();
      onRepositoryReady(demoRepo);
    } catch (err: any) {
      setError(err.message || 'Failed to load demo repository');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Drag & Drop Area */}
      {!uploadedRepo ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer ${
            isDragging
              ? 'border-indigo-500 bg-indigo-500/[0.06] scale-[1.01]'
              : 'border-white/[0.12] hover:border-indigo-500/50 bg-[#0C0E15]/60 hover:bg-[#0E1019]'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            accept=".zip"
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              {isUploading ? (
                <Loader2 className="w-7 h-7 animate-spin" />
              ) : (
                <UploadCloud className="w-7 h-7" />
              )}
            </div>

            <div className="space-y-1">
              <p className="text-base font-semibold text-white">
                {isUploading ? 'Extracting & Scanning Repository...' : 'Drop repository ZIP here'}
              </p>
              <p className="text-xs text-zinc-400">
                or <span className="text-indigo-400 font-medium underline underline-offset-2">browse files</span> from your computer
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[11px] text-zinc-500">
              <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">.py</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">.ts</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">.tsx</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">.js</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">.go</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">.rs</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">.java</span>
              <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">.cpp</span>
            </div>
          </div>
        </div>
      ) : (
        /* Repository Pre-scan Confirmation Card */
        <div className="bg-[#0C0E15] border border-white/[0.1] rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <FileArchive className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-semibold text-white">{uploadedRepo.name}</h4>
                <p className="text-xs text-zinc-400">Extracted and verified repository</p>
              </div>
            </div>

            <button
              onClick={() => {
                setUploadedRepo(null);
                setSelectedFile(null);
              }}
              className="text-xs text-zinc-400 hover:text-white px-2.5 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08]"
            >
              Change File
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.05]">
              <span className="text-[11px] text-zinc-500 block">Discovered Files</span>
              <span className="text-lg font-bold text-white font-mono">{uploadedRepo.file_count}</span>
            </div>
            <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.05]">
              <span className="text-[11px] text-zinc-500 block">Total Source Lines</span>
              <span className="text-lg font-bold text-white font-mono">{uploadedRepo.line_count.toLocaleString()}</span>
            </div>
            <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.05]">
              <span className="text-[11px] text-zinc-500 block">Estimated Chunks</span>
              <span className="text-lg font-bold text-indigo-400 font-mono">
                ~{Math.max(1, Math.ceil(uploadedRepo.line_count / 80))}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={handleStartIndexing}
              disabled={isUploading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.01] disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Local Embeddings...</span>
                </>
              ) : (
                <>
                  <span>Index Repository with pgvector</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="mt-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Or Try Demo Quick Button */}
      <div className="mt-8 text-center">
        <div className="relative flex items-center justify-center mb-6">
          <div className="border-t border-white/[0.06] w-full" />
          <span className="bg-[#08090D] px-3 text-xs text-zinc-500 font-medium">OR TEST IMMEDIATELY</span>
        </div>

        <button
          onClick={handleLoadDemo}
          disabled={isUploading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-zinc-200 hover:text-white transition-all shadow-sm group"
        >
          <Sparkles className="w-4 h-4 text-indigo-400 group-hover:rotate-12 transition-transform" />
          <span>Load CloudSaaS Demo Repository (Instant 1-Click)</span>
        </button>
      </div>
    </div>
  );
};
