import { GitService } from './gitService.ts';
import { traverseRepo, buildTree } from '../utils/fileUtils.ts';
import { detectFeatures } from '../utils/detector.ts';
import { AnalyzeResponse } from '../models/schemas.ts';

export class AnalyzerService {
  private gitService: GitService;

  constructor() {
    this.gitService = new GitService();
  }

  async analyze(repoUrl: string): Promise<AnalyzeResponse> {
    console.log(`Starting analysis for: ${repoUrl}`);
    
    // 1. Clone
    const localPath = await this.gitService.cloneRepo(repoUrl);
    const repoName = repoUrl.split('/').pop()?.replace('.git', '') || 'unknown';
    const repoOwner = this.gitService.getRepoOwner(repoUrl);

    // 2. File structure analysis
    const { files, directories, allFiles } = await traverseRepo(localPath);
    const tree = await buildTree(localPath, repoName);

    // 3. Language & Dependency & DevOps Detection
    const detection = await detectFeatures(allFiles, localPath);

    // 4. Metadata
    const lastCommit = await this.gitService.getLatestCommit(localPath);
    const size = await this.gitService.getRepoSize(localPath);
    const branches = await this.gitService.getBranchDetails(localPath);

    return {
      version: "isomorphic-v1",
      repo_name: repoName,
      repo_owner: repoOwner,
      total_files: files,
      total_directories: directories,
      last_edited: {
        author: lastCommit.author,
        date: lastCommit.date,
        hash: lastCommit.hash,
      },
      size: size,
      languages: detection.languages,
      frameworks: detection.frameworks,
      dependencies: detection.dependencies,
      devops: detection.devops,
      branches_count: branches.count,
      branches_details: branches.details,
      tree_structure: tree,
    };
  }
}
