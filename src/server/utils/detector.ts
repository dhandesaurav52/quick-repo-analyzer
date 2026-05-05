import fs from 'fs-extra';
import path from 'path';

export interface DetectionResult {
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
}

export async function detectFeatures(allFiles: string[], repoPath: string): Promise<DetectionResult> {
  const languagesSet = new Set<string>();
  const nodeDeps: { name: string; version: string }[] = [];
  const pythonDeps: { name: string; version: string }[] = [];
  const devops = {
    docker: false,
    jenkins: false,
    github_actions: false,
    gitlab_ci: false,
    circleci: false,
    travisci: false,
    terraform: false,
    kubernetes: false,
  };

  const extensionToLang: Record<string, string> = {
    '.js': 'JavaScript',
    '.jsx': 'JavaScript',
    '.ts': 'TypeScript',
    '.tsx': 'TypeScript',
    '.py': 'Python',
    '.java': 'Java',
    '.go': 'Go',
    '.rb': 'Ruby',
    '.cpp': 'C++',
    '.c': 'C',
    '.cs': 'C#',
    '.sh': 'Shell',
    '.html': 'HTML',
    '.css': 'CSS',
    '.php': 'PHP',
    '.rs': 'Rust',
    '.swift': 'Swift',
    '.kt': 'Kotlin',
    '.dart': 'Dart',
    '.sc': 'Scala',
    '.scala': 'Scala',
    '.lua': 'Lua',
    '.ex': 'Elixir',
    '.exs': 'Elixir',
  };

  const frameworksSet = new Set<string>();

  for (const file of allFiles) {
    const ext = path.extname(file).toLowerCase();
    if (extensionToLang[ext]) {
      languagesSet.add(extensionToLang[ext]);
    }

    const fileName = path.basename(file);

    // Dependency & Framework detection
    if (fileName === 'package.json') {
      try {
        const pkg = await fs.readJson(file);
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };
        const depKeys = Object.keys(deps);
        Object.entries(deps).forEach(([name, version]) => {
          nodeDeps.push({ name, version: version as string });
        });
        
        if (depKeys.includes('react')) frameworksSet.add('React');
        if (depKeys.includes('vue')) frameworksSet.add('Vue');
        if (depKeys.includes('next')) frameworksSet.add('Next.js');
        if (depKeys.some(d => d.startsWith('@angular/'))) frameworksSet.add('Angular');
        if (depKeys.includes('svelte')) frameworksSet.add('Svelte');
        if (depKeys.includes('express')) frameworksSet.add('Express');
      } catch (e) {}
    }

    if (fileName === 'requirements.txt') {
      try {
        const content = await fs.readFile(file, 'utf-8');
        const lines = content.split('\n').filter(l => l.trim() && !l.startsWith('#'));
        
        lines.forEach(line => {
          let name = line.trim();
          let version = 'n/a';
          
          if (name.includes('==')) {
            const parts = name.split('==');
            name = parts[0].trim();
            version = parts[1].trim();
          } else if (name.includes('>=')) {
            const parts = name.split('>=');
            name = parts[0].trim();
            version = '>=' + parts[1].trim();
          }
          
          pythonDeps.push({ name, version });
        });

        const lineNames = pythonDeps.map(d => d.name.toLowerCase());
        if (lineNames.includes('django')) frameworksSet.add('Django');
        if (lineNames.includes('flask')) frameworksSet.add('Flask');
        if (lineNames.includes('fastapi')) frameworksSet.add('FastAPI');
      } catch (e) {}
    }

    if (fileName === 'manage.py') {
      frameworksSet.add('Django');
    }

    if (fileName === 'artisan') {
      frameworksSet.add('Laravel');
      languagesSet.add('PHP');
    }

    if (fileName === 'gemfile') {
      languagesSet.add('Ruby');
      try {
        const content = await fs.readFile(file, 'utf-8');
        if (content.toLowerCase().includes("gem 'rails'")) frameworksSet.add('Ruby on Rails');
      } catch (e) {}
    }

    if (fileName === 'cargo.toml') {
      languagesSet.add('Rust');
    }

    if (fileName === 'pom.xml' || fileName === 'build.gradle') {
      languagesSet.add('Java');
    }

    // DevOps detection
    const lowerFileName = fileName.toLowerCase();
    if (lowerFileName === 'dockerfile' || lowerFileName.startsWith('dockerfile.') || lowerFileName.endsWith('.dockerfile')) {
      devops.docker = true;
    }
    if (fileName === 'Jenkinsfile') {
      devops.jenkins = true;
    }
    if (file.includes('.github/workflows')) {
      devops.github_actions = true;
    }
    if (fileName === '.gitlab-ci.yml') {
      devops.gitlab_ci = true;
    }
    if (file.includes('.circleci/config.yml')) {
      devops.circleci = true;
    }
    if (fileName === '.travis.yml') {
      devops.travisci = true;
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
    frameworks: Array.from(frameworksSet),
    dependencies: {
      node: nodeDeps,
      python: pythonDeps,
    },
    devops,
  };
}
