import { z } from 'zod';

export const AnalyzeRequestSchema = z.object({
  repo_url: z.string().url('Invalid repository URL'),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export interface AnalyzeResponse {
  version: string;
  repo_name: string;
  repo_owner: string;
  total_files: number;
  total_directories: number;
  last_edited: {
    author: string;
    date: string;
    hash: string;
  };
  size: string;
  languages: string[];
  frameworks: string[];
  dependencies: {
    node: { name: string; version: string }[];
    python: { name: string; version: string }[];
  };
  devops: {
    docker: boolean;
    jenkins: boolean;
    github_actions: boolean;
    gitlab_ci: boolean;
    circleci: boolean;
    travisci: boolean;
    terraform: boolean;
    kubernetes: boolean;
  };
  branches_count: number;
  branches_details: {
    name: string;
    commit_count: number;
  }[];
  tree_structure: RepoNode;
}

export interface RepoNode {
  name: string;
  type: 'file' | 'directory';
  children?: RepoNode[];
}
