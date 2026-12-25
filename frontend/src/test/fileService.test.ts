import { describe, it, expect, beforeEach } from 'vitest';
import { fileService } from '../services/fileService';

describe('fileService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores token-free relative file paths for persistence', () => {
    localStorage.setItem('token', 'secret-jwt-123');
    expect(fileService.getStoredFilePath('abc123')).toBe('/api/files/abc123');
    expect(fileService.getFileUrl('abc123')).toContain('/api/files/abc123?token=secret-jwt-123');
  });

  it('rewrites stored /api/files avatar URLs with the active JWT token', () => {
    localStorage.setItem('token', 'fresh-jwt');
    expect(fileService.resolveAvatarUrl('/api/files/img-9?token=stale-jwt')).toContain(
      '/api/files/img-9?token=fresh-jwt'
    );
    expect(fileService.resolveAvatarUrl('https://cdn.example.com/avatar.png')).toBe(
      'https://cdn.example.com/avatar.png'
    );
  });
});
