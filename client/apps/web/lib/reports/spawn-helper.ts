/**
 * Shared helper for spawning the Python report generators. Used by all three
 * /api/reports/stage1/export* routes.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';

const PYTHON_CANDIDATES = process.env.PYTHON
  ? [process.env.PYTHON]
  : process.platform === 'win32'
    ? ['py', 'python', 'python3']
    : ['python3', 'python'];

export const REPORTS_DIR = path.join(process.cwd(), 'lib', 'reports');

export function runReportGenerator(
  scriptName: string,
  jsonPayload: string,
): Promise<Buffer> {
  const script = path.join(REPORTS_DIR, scriptName);
  return new Promise((resolve, reject) => {
    let lastErr: Error | undefined;
    const tryNext = (idx: number) => {
      if (idx >= PYTHON_CANDIDATES.length) {
        reject(
          lastErr ??
            new Error(
              `Could not find a working Python interpreter. Tried: ${PYTHON_CANDIDATES.join(', ')}`,
            ),
        );
        return;
      }
      const exe = PYTHON_CANDIDATES[idx]!;
      const child = spawn(exe, [script], {
        cwd: REPORTS_DIR,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
        windowsHide: true,
      });
      const out: Buffer[] = [];
      const errOut: Buffer[] = [];
      child.stdout.on('data', (c: Buffer) => out.push(c));
      child.stderr.on('data', (c: Buffer) => errOut.push(c));
      child.on('error', (e) => {
        lastErr = e;
        tryNext(idx + 1);
      });
      child.on('close', (code) => {
        if (code === 0) {
          resolve(Buffer.concat(out));
        } else {
          const stderr = Buffer.concat(errOut).toString('utf-8').trim();
          reject(new Error(`${scriptName} exit ${code}: ${stderr || '(no stderr)'}`));
        }
      });
      child.stdin.write(jsonPayload, 'utf-8');
      child.stdin.end();
    };
    tryNext(0);
  });
}

export function sanitizeFileName(name: string): string {
  return name
    .replace(/[<>:"/\\|?*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
