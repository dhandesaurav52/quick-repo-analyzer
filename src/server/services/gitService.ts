import * as git from 'isomorphic-git';
import http from 'isomorphic-git/http/node';
import fs from 'fs-extra';
import path from 'path';

export class GitService {
  private tempDir: string;

  constructor() {
    this.tempDir = path.join(process.cwd(), 'temp_repos');
  }

  async cloneRepo(repoUrl: string): Promise<string> {
    const parts = repoUrl.replace(/\/$/, '').split('/');
    const repoName = parts.pop()?.replace('.git', '') || 'unknown';
    const localPath = path.join(this.tempDir, repoName);

    // Ensure temp directory exists
    await fs.ensureDir(this.tempDir);

    // If repo exists, delete and re-clone (as per requirement)
    if (await fs.pathExists(localPath)) {
      await fs.remove(localPath);
    }

    try {
      // Proactive check: Verify if the URL is publicly accessible before cloning
      const response = await fetch(repoUrl, { 
        method: 'HEAD',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; RepoAnalyzer/1.0)'
        }
      });
      if (!response.ok) {
        if (response.status === 404 || response.status === 403 || response.status === 401) {
          throw new Error(`The Provided URL is of private Repo. please make it public or clone to analyse it.`);
        }
      }
    } catch (e: any) {
      if (e.message.includes('public')) throw e;
      // Fallback if fetch fails for other reasons (e.g. network), let git clone handle it
    }

    try {
      const onAuth = () => {
        const effectiveToken = process.env.GIT_TOKEN || process.env.GITHUB_TOKEN;
        if (effectiveToken) {
          return { username: effectiveToken, password: '' };
        }
        return undefined;
      };

      await git.clone({
        fs,
        http,
        dir: localPath,
        url: repoUrl,
        singleBranch: false,
        onAuth,
      });
      return localPath;
    } catch (error: any) {
      const message = error.message;
      const isPrivateError = message.includes('private Repo') || 
                            message.includes('401') || 
                            message.includes('403') || 
                            message.includes('Forbidden') || 
                            message.includes('Unauthorized');
      
      if (!isPrivateError) {
        console.error(`Cloning failure: ${message}`);
      }
      
      if (message.includes('401') || message.includes('Unauthorized')) {
        throw new Error(`The Provided URL is of private Repo. please make it public or clone to analyse it.`);
      }

      if (message.includes('403') || message.includes('Forbidden')) {
        throw new Error(`The Provided URL is of private Repo. please make it public or clone to analyse it.`);
      }

      if (message.includes('404')) {
        throw new Error(`The Provided URL is of private Repo. please make it public or clone to analyse it.`);
      }
      
      throw new Error(`Failed to clone repository: ${message}`);
    }
  }

  getRepoOwner(repoUrl: string): string {
    const parts = repoUrl.replace(/\/$/, '').split('/');
    if (parts.length >= 2) {
      const ownerPart = parts[parts.length - 2];
      if (ownerPart.includes(':')) {
        return ownerPart.split(':').pop() || 'Unknown';
      }
      return ownerPart;
    }
    return 'Unknown';
  }

  async getBranchDetails(localPath: string) {
    const branchNames = await git.listBranches({ fs, dir: localPath, remote: 'origin' });
    
    const details = await Promise.all(branchNames.map(async (name) => {
      const commits = await git.log({ fs, dir: localPath, ref: `origin/${name}` });
      return {
        name,
        commit_count: commits.length // Note: log with depth 1 or limited might not give full count
        // isomorphic-git log reads the objects. If we did a shallow clone, we might not get full count.
        // But for "Phase 1", maybe it's okay or I should fetch full history.
      };
    }));

    return {
      count: branchNames.length,
      details
    };
  }

  async getLatestCommit(localPath: string) {
    const [latest] = await git.log({ fs, dir: localPath, depth: 1 });
    return {
      author: latest?.commit.author.name || 'Unknown',
      date: latest?.commit.author.timestamp ? new Date(latest.commit.author.timestamp * 1000).toISOString() : 'Unknown',
      hash: latest?.oid || 'Unknown',
    };
  }

  async getRepoSize(localPath: string): Promise<string> {
    const { size } = await this.getDirSize(localPath);
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  private async getDirSize(directory: string): Promise<{ size: number }> {
    let size = 0;
    const files = await fs.readdir(directory);

    for (const file of files) {
      const filePath = path.join(directory, file);
      const stats = await fs.stat(filePath);

      if (stats.isDirectory()) {
        const { size: subDirSize } = await this.getDirSize(filePath);
        size += subDirSize;
      } else {
        size += stats.size;
      }
    }

    return { size };
  }
}
