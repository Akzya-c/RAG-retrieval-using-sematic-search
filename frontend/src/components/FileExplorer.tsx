'use client';

import React, { useState } from 'react';
import { 
  Folder, 
  FolderOpen, 
  FileCode, 
  ChevronRight, 
  ChevronDown,
  FileText,
  FileJson
} from 'lucide-react';
import { FileTreeNode } from '@/types';

interface FileExplorerProps {
  tree: FileTreeNode[];
  selectedFilePath: string | null;
  onSelectFile: (filePath: string) => void;
}

const getLanguageBadge = (language?: string) => {
  switch (language) {
    case 'python':
      return <span className="text-[10px] text-yellow-400 font-mono">py</span>;
    case 'typescript':
      return <span className="text-[10px] text-blue-400 font-mono">ts</span>;
    case 'javascript':
      return <span className="text-[10px] text-amber-400 font-mono">js</span>;
    case 'markdown':
      return <span className="text-[10px] text-indigo-400 font-mono">md</span>;
    case 'json':
    case 'yaml':
      return <span className="text-[10px] text-orange-400 font-mono">cfg</span>;
    default:
      return <FileCode className="w-3.5 h-3.5 text-zinc-400" />;
  }
};

const TreeNodeItem: React.FC<{
  node: FileTreeNode;
  selectedFilePath: string | null;
  onSelectFile: (filePath: string) => void;
  level: number;
}> = ({ node, selectedFilePath, onSelectFile, level }) => {
  const [isOpen, setIsOpen] = useState(true);

  if (node.type === 'directory') {
    return (
      <div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          style={{ paddingLeft: `${level * 12 + 8}px` }}
          className="w-full flex items-center gap-1.5 py-1 px-2 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03] rounded transition-colors text-left group"
        >
          {isOpen ? (
            <ChevronDown className="w-3 h-3 text-zinc-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0" />
          )}
          {isOpen ? (
            <FolderOpen className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          ) : (
            <Folder className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          )}
          <span className="truncate font-medium group-hover:text-white">{node.name}</span>
        </button>

        {isOpen && node.children && (
          <div>
            {node.children.map((child) => (
              <TreeNodeItem
                key={child.path}
                node={child}
                selectedFilePath={selectedFilePath}
                onSelectFile={onSelectFile}
                level={level + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isSelected = selectedFilePath === node.path;

  return (
    <button
      onClick={() => onSelectFile(node.path)}
      style={{ paddingLeft: `${level * 12 + 20}px` }}
      className={`w-full flex items-center justify-between py-1 px-2 text-xs rounded transition-colors text-left ${
        isSelected
          ? 'bg-indigo-600/20 text-indigo-300 font-medium border-l-2 border-indigo-500'
          : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03]'
      }`}
    >
      <div className="flex items-center gap-2 truncate">
        {getLanguageBadge(node.language)}
        <span className="truncate">{node.name}</span>
      </div>
    </button>
  );
};

export const FileExplorer: React.FC<FileExplorerProps> = ({
  tree,
  selectedFilePath,
  onSelectFile,
}) => {
  return (
    <div className="h-full flex flex-col">
      <div className="px-3 py-2 border-b border-white/[0.06] flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
          Explorer
        </span>
      </div>
      <div className="flex-1 overflow-y-auto py-2 space-y-0.5">
        {tree.length === 0 ? (
          <p className="px-4 py-8 text-xs text-zinc-500 text-center">No source files found</p>
        ) : (
          tree.map((node) => (
            <TreeNodeItem
              key={node.path}
              node={node}
              selectedFilePath={selectedFilePath}
              onSelectFile={onSelectFile}
              level={0}
            />
          ))
        )}
      </div>
    </div>
  );
};
