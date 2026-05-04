import * as git from 'isomorphic-git';
// @ts-ignore
import http from 'isomorphic-git/http/node/index.js';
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
      await git.clone({
        fs,
        http,
        dir: localPath,
        url: repoUrl,
        singleBranch: false,
      });
      return localPath;
    } catch (error: any) {
      console.error(`Cloning failure: ${error.message}`);
      throw new Error(`Failed to clone repository: ${error.message}`);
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
