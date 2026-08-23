export interface Repository {
  id: string;
  name: string;
  created_at: string;
  status: 'uploaded' | 'scanning' | 'chunking' | 'embedding' | 'indexed' | 'failed';
  file_count: number;
  line_count: number;
  chunk_count: number;
  language_stats: Record<string, number>;
  error_message?: string | null;
}

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  language?: string;
  children?: FileTreeNode[];
}

export interface FileContent {
  path: string;
  language: string;
  content: string;
  line_count: number;
}

export interface SearchResultItem {
  file_path: string;
  language: string;
  start_line: number;
  end_line: number;
  content: string;
  similarity: number;
}

export interface SearchResponse {
  query: string;
  repository_id: string;
  top_k: number;
  results: SearchResultItem[];
  execution_time_ms: number;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  created_at: string;
  results_count: number;
}

export interface HighlightRange {
  filePath: string;
  startLine: number;
  endLine: number;
}
