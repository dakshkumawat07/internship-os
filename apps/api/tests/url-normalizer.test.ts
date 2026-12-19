import {
  isLikelyRepositoryUrl,
  normalizeDemoUrl,
  normalizeRepositoryUrl,
} from '../src/lib/url-normalizer';
import { AppError } from '../src/lib/errors';

describe('url-normalizer', () => {
  it('canonicalizes equivalent GitHub repository URLs to the same key', () => {
    const variants = [
      'https://github.com/Alice/Internship-OS',
      'https://www.github.com/alice/internship-os.git',
      'http://github.com/alice/internship-os/',
      'https://github.com/alice/internship-os/tree/main/apps/api',
      'https://github.com/alice/internship-os?tab=readme-ov-file#overview',
    ];

    const normalized = variants.map((v) => normalizeRepositoryUrl(v).normalizedValue);
    expect(new Set(normalized).size).toBe(1);
    expect(normalized[0]).toBe('github.com/alice/internship-os');
  });

  it('extracts repoOwner and repoName cleanly', () => {
    const info = normalizeRepositoryUrl('https://github.com/dakshkumawat07/internship-os.git');
    expect(info.repoOwner).toBe('dakshkumawat07');
    expect(info.repoName).toBe('internship-os');
    expect(info.cleanUrl).toBe('https://github.com/dakshkumawat07/internship-os');
  });

  it('normalizes demo URLs deterministically', () => {
    const a = normalizeDemoUrl('https://www.MyApp.example.com/');
    const b = normalizeDemoUrl('http://myapp.example.com:80?utm_source=demo#hero');
    expect(a).toBe('myapp.example.com');
    expect(b).toBe('myapp.example.com');
  });

  it('rejects unsafe non-http protocols', () => {
    expect(() => normalizeRepositoryUrl('javascript:alert(1)')).toThrow(AppError);
    expect(() => normalizeDemoUrl('ftp://example.com/file')).toThrow(AppError);
  });

  it('detects repository hosts accurately', () => {
    expect(isLikelyRepositoryUrl('https://github.com/alice/repo')).toBe(true);
    expect(isLikelyRepositoryUrl('https://gitlab.com/org/project')).toBe(true);
    expect(isLikelyRepositoryUrl('https://example.com/demo')).toBe(false);
  });
});
