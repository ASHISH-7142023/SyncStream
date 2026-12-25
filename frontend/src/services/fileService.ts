import api from './api';

export interface FileUploadResponse {
  fileId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
}

export const fileService = {
  uploadFile: async (file: File): Promise<FileUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await api.post('/api/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data;
  },

  getStoredFilePath: (fileId: string): string => `/api/files/${fileId}`,

  getFileUrl: (fileId: string): string => {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://localhost:8080');
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const base = `${API_BASE_URL}/api/files/${fileId}`;
    return token ? `${base}?token=${encodeURIComponent(token)}` : base;
  },

  resolveAvatarUrl: (avatar?: string | null): string => {
    if (!avatar) return '';
    const match = avatar.match(/\/api\/files\/(?:download\/)?([^/?#]+)/);
    if (match && match[1]) {
      return fileService.getFileUrl(match[1]);
    }
    return avatar;
  }
};

