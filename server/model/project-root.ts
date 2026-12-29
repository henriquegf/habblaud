// Uma sala por projeto: a sessão aberta num worktree do git (`git worktree add`, ou o `<repo>-<n>-<papel>` que o
// orquestrador da fábrica cria por issue) entra na sala da pasta principal do repositório, não numa sala por branch.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';

/** `<repo>-<issue>-<papel>`: nome do worktree da fábrica; vale quando o worktree já foi removido. */
const FACTORY_WORKTREE = /^(.+)-\d+-(?:analista|tech-lead|ux|backend|fullstack|dba|devops|integracoes|qa)$/;

const cache = new Map<string, string>();

/** Pasta principal do repositório quando `cwd` é um worktree do git; senão o próprio `cwd`. */
export function projectRoot(cwd: string): string {
  const hit = cache.get(cwd);
  if (hit !== undefined) return hit;
  const root = fromGitFile(cwd) ?? fromFactoryName(cwd) ?? cwd;
  cache.set(cwd, root);
  return root;
}

/** Esquece o que foi resolvido (worktree criado ou removido depois da primeira consulta). */
export function clearProjectRootCache(): void {
  cache.clear();
}

/** Em worktree, `<cwd>/.git` é um arquivo `gitdir: <repo>/.git/worktrees/<nome>`. */
function fromGitFile(cwd: string): string | undefined {
  const dotGit = join(cwd, '.git');
  try {
    if (!statSync(dotGit).isFile()) return undefined;
    const match = /^gitdir:\s*(.+)$/m.exec(readFileSync(dotGit, 'utf8'));
    if (!match) return undefined;
    const gitdir = isAbsolute(match[1].trim()) ? match[1].trim() : resolve(cwd, match[1].trim());
    const worktrees = dirname(gitdir);
    if (!worktrees.endsWith('worktrees')) return undefined; // submódulo: `.git/modules/…`, não é worktree
    const common = dirname(worktrees);
    return common.endsWith('.git') ? dirname(common) : undefined;
  } catch {
    return undefined;
  }
}

function fromFactoryName(cwd: string): string | undefined {
  const name = cwd.split('/').pop() ?? '';
  const match = FACTORY_WORKTREE.exec(name);
  if (!match) return undefined;
  const main = join(dirname(cwd), match[1]);
  return existsSync(join(main, '.git')) ? main : undefined;
}
