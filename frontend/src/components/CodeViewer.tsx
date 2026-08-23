'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Copy, Check, FileCode, ExternalLink } from 'lucide-react';
import Prism from 'prismjs';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-bash';
import { FileContent, HighlightRange } from '@/types';

interface CodeViewerProps {
  file: FileContent | null;
  highlightRange?: HighlightRange | null;
}

export const CodeViewer: React.FC<CodeViewerProps> = ({ file, highlightRange }) => {
  const [copied, setCopied] = useState(false);
  const codeContainerRef = useRef<HTMLDivElement>(null);
  const targetLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Prism.highlightAll();
  }, [file]);

  // Scroll to highlight range if matching file
  useEffect(() => {
    if (
      highlightRange &&
      file &&
      highlightRange.filePath === file.path &&
      targetLineRef.current
    ) {
      setTimeout(() => {
        targetLineRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 100);
    }
  }, [highlightRange, file]);

  const handleCopy = () => {
    if (!file) return;
    navigator.clipboard.writeText(file.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!file) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-[#090A0F] text-zinc-500">
        <FileCode className="w-12 h-12 text-zinc-700 mb-3" />
        <p className="text-sm font-medium text-zinc-400">No file selected</p>
        <p className="text-xs text-zinc-600 mt-1">Select a file from the explorer or click a search result citation.</p>
      </div>
    );
  }

  const lines = file.content.split('\n');
  const isTargetFile = highlightRange?.filePath === file.path;

  return (
    <div className="h-full flex flex-col bg-[#090A0F] border-r border-white/[0.06] overflow-hidden">
      {/* Header / Tab Bar */}
      <div className="h-10 border-b border-white/[0.06] bg-[#0C0E14] px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 truncate">
          <span className="text-xs font-mono text-indigo-400 font-semibold truncate">
            {file.path}
          </span>
          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-zinc-400 border border-white/[0.06]">
            {file.language}
          </span>
          <span className="text-[11px] text-zinc-500 font-mono">
            {file.line_count} lines
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isTargetFile && highlightRange && (
            <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded">
              Citation: Lines {highlightRange.startLine}–{highlightRange.endLine}
            </span>
          )}
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white px-2 py-1 rounded hover:bg-white/[0.06] transition-colors"
            title="Copy entire file"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 text-[11px]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="text-[11px]">Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Area with Line Numbers and Citation Highlighting */}
      <div ref={codeContainerRef} className="flex-1 overflow-auto font-mono text-xs leading-5">
        <div className="min-w-full inline-block py-2">
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            const isHighlighted =
              isTargetFile &&
              highlightRange &&
              lineNum >= highlightRange.startLine &&
              lineNum <= highlightRange.endLine;
            const isStartLine = isTargetFile && highlightRange?.startLine === lineNum;

            return (
              <div
                key={lineNum}
                ref={isStartLine ? targetLineRef : undefined}
                className={`flex items-stretch group transition-colors ${
                  isHighlighted ? 'line-highlight' : 'hover:bg-white/[0.02]'
                }`}
              >
                {/* Line Number */}
                <div
                  className={`w-12 shrink-0 select-none text-right pr-4 py-0.5 border-r border-white/[0.04] text-[11px] ${
                    isHighlighted ? 'text-indigo-400 font-semibold bg-indigo-500/10' : 'text-zinc-600 group-hover:text-zinc-400'
                  }`}
                >
                  {lineNum}
                </div>

                {/* Code Line Content */}
                <div className="flex-1 pl-4 pr-6 py-0.5 whitespace-pre font-mono text-zinc-200">
                  {line || ' '}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
