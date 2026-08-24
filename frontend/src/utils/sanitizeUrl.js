/**
 * Sanitizes in-app routing navigation paths to prevent open redirect vulnerabilities (CVE-2025-68470).
 * Replaces leading backslashes with standard forward slashes and ensures paths stay internal.
 */
export const sanitizeNavigationPath = (path) => {
  if (typeof path !== 'string') return '/';

  // Replace any backslashes with forward slashes
  let cleanPath = path.replace(/\\+/g, '/').trim();

  // Prevent protocol relative URLs (e.g. //evil.com)
  if (cleanPath.startsWith('//')) {
    cleanPath = '/' + cleanPath.replace(/^\/+/, '');
  }

  // Ensure path starts with a single /
  if (!cleanPath.startsWith('/')) {
    cleanPath = '/' + cleanPath;
  }

  return cleanPath;
};
