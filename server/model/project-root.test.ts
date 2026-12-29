import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearProjectRootCache, projectRoot } from './project-root';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'habblaud-root-'));
  clearProjectRootCache();
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function repo(name: string): string {
  const main = join(dir, name);
  mkdirSync(join(main, '.git', 'worktrees'), { recursive: true });
  return main;
}

function worktree(main: string, folder: string, gitName: string): string {
  const wt = join(dir, folder);
  mkdirSync(wt, { recursive: true });
  mkdirSync(join(main, '.git', 'worktrees', gitName), { recursive: true });
  writeFileSync(join(wt, '.git'), `gitdir: ${join(main, '.git', 'worktrees', gitName)}\n`);
  return wt;
}

describe('projectRoot', () => {
  it('worktree do git cai na sala da pasta principal, qualquer que seja o nome da pasta ou da branch', () => {
    const main = repo('luzelo');
    expect(projectRoot(worktree(main, 'luzelo-269-fullstack', 'luzelo-269-fullstack'))).toBe(main);
    expect(projectRoot(worktree(main, 'feature-x', 'x'))).toBe(main);
  });

  it('pasta comum, repositório principal e submódulo ficam como estão', () => {
    const main = repo('app');
    expect(projectRoot(main)).toBe(main);
    expect(projectRoot(join(dir, 'solta'))).toBe(join(dir, 'solta'));
    const sub = join(dir, 'sub');
    mkdirSync(sub);
    writeFileSync(join(sub, '.git'), `gitdir: ${join(main, '.git', 'modules', 'sub')}\n`);
    expect(projectRoot(sub)).toBe(sub);
  });

  it('worktree da fábrica já removido volta para o projeto pelo nome, se o projeto existir', () => {
    const main = repo('Auth');
    expect(projectRoot(join(dir, 'Auth-162-qa'))).toBe(main);
    expect(projectRoot(join(dir, 'Outro-5-qa'))).toBe(join(dir, 'Outro-5-qa'));
  });
});
