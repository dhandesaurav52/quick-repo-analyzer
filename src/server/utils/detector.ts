import fs from 'fs-extra';
import path from 'path';

export interface DetectionResult {
  languages: string[];
  dependencies: {
    node: string[];
    python: string[];
  };
  devops: {
    docker: boolean;
    jenkins: boolean;
    github_actions: boolean;
    terraform: boolean;
    kubernetes: boolean;
  };
}

export async function detectFeatures(allFiles: string[], repoPath: string): Promise<DetectionResult> {
  const languagesSet = new Set<string>();
  const nodeDeps: string[] = [];
  const pythonDeps: string[] = [];
  const devops = {
    docker: false,
    jenkins: false,
    github_actions: false,
    terraform: false,
    kubernetes: false,
  };

  const extensionToLang: Record<string, string> = {
    '.js': 'JavaScript',
    '.ts': 'TypeScript',
    '.py': 'Python',
    '.java': 'Java',
    '.go': 'Go',
    '.rb': 'Ruby',
    '.cpp': 'C++',
    '.c': 'C',
    '.sh': 'Shell',
    '.html': 'HTML',
    '.css': 'CSS',
    '.php': 'PHP',
  };

  for (const file of allFiles) {
    const ext = path.extname(file).toLowerCase();
    if (extensionToLang[ext]) {
      languagesSet.add(extensionToLang[ext]);
    }

    const fileName = path.basename(file);

    // Dependency detection
    if (fileName === 'package.json') {
      try {
        const pkg = await fs.readJson(file);
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };
        nodeDeps.push(...Object.keys(deps));
      } catch (e) {}
    }

    if (fileName === 'requirements.txt') {
      try {
        const content = await fs.readFile(file, 'utf-8');
        const lines = content.split('\n').map(l => l.trim().split('==')[0].split('>=')[0]).filter(l => l && !l.startsWith('#'));
        pythonDeps.push(...lines);
      } catch (e) {}
    }

    if (fileName === 'pom.xml') {
      languagesSet.add('Java');
    }

    // DevOps detection
    if (fileName === 'Dockerfile' || fileName.includes('.dockerfile')) {
      devops.docker = true;
    }
    if (fileName === 'Jenkinsfile') {
      devops.jenkins = true;
    }
    if (file.includes('.github/workflows')) {
      devops.github_actions = true;
    }
    if (ext === '.tf') {
      devops.terraform = true;
    }
    if (ext === '.yaml' || ext === '.yml') {
      // Basic K8s detection - look for common patterns in content if needed, 
      // but the prompt says base detection on files
      const content = await fs.readFile(file, 'utf-8');
      if (content.includes('apiVersion:') && content.includes('kind:')) {
        devops.kubernetes = true;
      }
    }
  }

  return {
    languages: Array.from(languagesSet),
    dependencies: {
      node: nodeDeps,
      python: pythonDeps,
    },
    devops,
  };
}
