import { 
  Repository, 
  FileTreeNode, 
  FileContent, 
  SearchResponse, 
  SearchHistoryItem 
} from '../types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Accept': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    let errorDetail = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (data.detail) {
        errorDetail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // ignore
    }
    throw new ApiError(response.status, errorDetail);
  }

  return response.json();
}

export const api = {
  // Health
  checkHealth: () => request<{ status: string; embedding_model: string; database: string }>('/health'),

  // Repositories
  listRepositories: () => request<Repository[]>('/repositories'),
  
  getRepository: (id: string) => request<Repository>(`/repositories/${id}`),

  uploadRepositoryZip: async (file: File): Promise<Repository> => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Repository>('/repositories/upload', {
      method: 'POST',
      body: formData,
    });
  },

  createDemoRepository: () => request<Repository>('/repositories/demo', {
    method: 'POST',
  }),

  indexRepository: (id: string) => request<Repository>(`/repositories/${id}/index`, {
    method: 'POST',
  }),

  getFileTree: (id: string) => request<FileTreeNode[]>(`/repositories/${id}/files`),

  getFileContent: (id: string, filePath: string) => 
    request<FileContent>(`/repositories/${id}/files/${encodeURIComponent(filePath)}`),

  // Search
  searchRepository: (id: string, query: string, top_k: number = 5) => 
    request<SearchResponse>(`/repositories/${id}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, top_k }),
    }),

  getSearchHistory: (id: string) => 
    request<SearchHistoryItem[]>(`/repositories/${id}/search-history`),
};
