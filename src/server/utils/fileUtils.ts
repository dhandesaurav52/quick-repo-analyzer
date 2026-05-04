import fs from 'fs-extra';
import path from 'path';
import { RepoNode } from '../models/schemas.ts';

export async function buildTree(dirPath: string, rootName: string): Promise<RepoNode> {
  const stats = await fs.stat(dirPath);
  const node: RepoNode = {
    name: rootName,
    type: stats.isDirectory() ? 'directory' : 'file',
  };

  if (stats.isDirectory()) {
    const entries = await fs.readdir(dirPath);
    node.children = [];
    for (const entry of entries) {
      if (entry === '.git') continue;
      const childPath = path.join(dirPath, entry);
      node.children.push(await buildTree(childPath, entry));
    }
    // Sort directories first, then files alphabetically
    node.children.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'directory' ? -1 : 1;
    });
  }

  return node;
}

export async function traverseRepo(dirPath: string): Promise<{ files: number; directories: number; allFiles: string[] }> {
  let filesCount = 0;
  let dirsCount = 0;
  const allFiles: string[] = [];

  async function walk(currentPath: string) {
    const entries = await fs.readdir(currentPath, { withFileTypes: true });

    for (const entry of entries) {
      // Skip .git directory
      if (entry.name === '.git') continue;

      const fullPath = path.join(currentPath, entry.name);
      if (entry.isDirectory()) {
        dirsCount++;
        await walk(fullPath);
      } else {
        filesCount++;
        allFiles.push(fullPath);
      }
    }
  }

  await walk(dirPath);
  return { files: filesCount, directories: dirsCount, allFiles };
}
