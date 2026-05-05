import React, { useState } from 'react';
import { Search, Github, FileText, Folder, Clock, HardDrive, Code2, Boxes, ShieldCheck, AlertCircle, Loader2, ChevronRight, ChevronDown, File, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PipelineFlow } from './components/PipelineFlow';

interface RepoNode {
  name: string;
  type: 'file' | 'directory';
  children?: RepoNode[];
}

interface AnalyzeResponse {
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

interface TreeItemProps {
  node: RepoNode;
  depth?: number;
}

const TreeItem = ({ node, depth = 0 }: TreeItemProps) => {
  const [isOpen, setIsOpen] = useState(depth < 1); // Expand root by default

  const hasChildren = node.type === 'directory' && node.children && node.children.length > 0;

  return (
    <div className="select-none">
      <div 
        className={`flex items-center gap-2 py-1 px-2 rounded-lg cursor-pointer transition-colors ${
          node.type === 'directory' ? 'hover:bg-slate-100' : 'hover:bg-indigo-50'
        }`}
        style={{ paddingLeft: `${depth * 1.25 + 0.5}rem` }}
        onClick={() => node.type === 'directory' && setIsOpen(!isOpen)}
      >
        {node.type === 'directory' ? (
          <>
            {isOpen ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
            <Folder size={16} className="text-indigo-500 fill-indigo-50" />
          </>
        ) : (
          <>
            <div className="w-3.5" /> {/* Spacing for chevron */}
            <File size={16} className="text-slate-400" />
          </>
        )}
        <span className={`text-sm font-medium ${node.type === 'directory' ? 'text-slate-700' : 'text-slate-600'}`}>
          {node.name}
        </span>
      </div>
      
      {node.type === 'directory' && isOpen && node.children && (
        <div className="mt-0.5">
          {node.children.map((child, idx) => (
            /* @ts-ignore */
            <TreeItem key={`${child.name}-${idx}`} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [branchFilter, setBranchFilter] = useState('');
  const [branchSort, setBranchSort] = useState<'name' | 'commits'>('commits');

  const filteredBranches = result?.branches_details
    .filter(b => b.name.toLowerCase().includes(branchFilter.toLowerCase()))
    .sort((a, b) => {
      if (branchSort === 'commits') return b.commit_count - a.commit_count;
      return a.name.localeCompare(b.name);
    }) || [];

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          repo_url: url
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Failed to analyze repository');
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 text-center">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center justify-center p-3 bg-indigo-600 text-white rounded-2xl mb-4 shadow-lg shadow-indigo-200"
          >
            <Github size={32} />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-4xl font-bold tracking-tight text-slate-900 mb-2"
          >
            Repo Analyzer
          </motion.h1>
          <p className="text-slate-500 text-lg">Extract structural insights from any GitHub repository</p>
        </header>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-2 rounded-2xl shadow-xl shadow-slate-200 mb-8 border border-white"
        >
          <form onSubmit={handleAnalyze} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/octocat/Hello-World"
                className="w-full pl-12 pr-4 py-4 rounded-xl text-slate-700 bg-slate-50 border-transparent focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-4 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : 'Analyze'}
            </button>
          </form>
        </motion.div>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl flex items-start gap-3 mb-8"
            >
              <AlertCircle className="shrink-0 mt-0.5" size={20} />
              <div>
                <p className="font-semibold">Analysis Failed</p>
                <p className="text-sm opacity-90">{error}</p>
              </div>
            </motion.div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Stats Card */}
                <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-100">
                  <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Github size={14} /> Repository Overview
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-slate-600">
                        <Github size={18} className="text-indigo-500" />
                        <span>Owner</span>
                      </div>
                      <span className="font-medium text-indigo-600">{result.repo_owner}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-slate-600">
                        <Folder size={18} className="text-indigo-500" />
                        <span>Repo Name</span>
                      </div>
                      <span className="font-mono font-medium">{result.repo_name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-slate-600">
                        <FileText size={18} className="text-indigo-500" />
                        <span>Total Files</span>
                      </div>
                      <span className="font-medium">{result.total_files}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-slate-600">
                        <HardDrive size={18} className="text-indigo-500" />
                        <span>Total Size</span>
                      </div>
                      <span className="font-medium">{result.size}</span>
                    </div>
                    <div className="pt-4 border-t border-slate-50">
                      <div className="flex items-start gap-3 text-slate-600">
                        <Clock size={18} className="text-indigo-500 mt-0.5" />
                        <div>
                          <p className="text-sm text-slate-400">Last Commit</p>
                          <p className="text-sm font-medium">{result.last_edited.author}</p>
                          <p className="text-xs font-mono text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded mt-1 inline-block">
                            {result.last_edited.hash.substring(0, 7)}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">{new Date(result.last_edited.date).toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tech Stack Card */}
                <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-100">
                  <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Code2 size={14} /> Tech Stack
                  </h3>
                  <div className="space-y-6">
                    <div>
                      <p className="text-sm text-slate-400 mb-2">Languages Detected</p>
                      <div className="flex flex-wrap gap-2">
                        {result.languages.map(lang => (
                          <span key={lang} className="px-3 py-1 bg-indigo-50 text-indigo-700 text-sm font-medium rounded-lg border border-indigo-100">
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>

                    {result.frameworks.length > 0 && (
                      <div>
                        <p className="text-sm text-slate-400 mb-2">Frameworks</p>
                        <div className="flex flex-wrap gap-2">
                          {result.frameworks.map(framework => (
                            <span key={framework} className="px-3 py-1 bg-teal-50 text-teal-700 text-sm font-medium rounded-lg border border-teal-100 flex items-center gap-1.5">
                              <ShieldCheck size={12} className="text-teal-500" />
                              {framework}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-slate-400 mb-2 flex items-center gap-2">
                          <Boxes size={14} /> Node.js Dependencies ({result.dependencies.node.length})
                        </p>
                        <div className="max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                          <div className="flex flex-wrap gap-1.5">
                            {result.dependencies.node.slice(0, 15).map(dep => (
                              <span key={dep.name} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-md flex items-center gap-1 group relative">
                                <span className="font-medium">{dep.name}</span>
                                <span className="text-[10px] opacity-40">{dep.version}</span>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                                  {dep.name}@{dep.version}
                                </div>
                              </span>
                            ))}
                            {result.dependencies.node.length > 15 && (
                              <span className="text-xs text-slate-400 self-center">+{result.dependencies.node.length - 15} more</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {result.dependencies.python.length > 0 && (
                        <div>
                          <p className="text-sm text-slate-400 mb-2 flex items-center gap-2">
                            <Boxes size={14} /> Python Dependencies ({result.dependencies.python.length})
                          </p>
                          <div className="max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                            <div className="flex flex-wrap gap-1.5">
                              {result.dependencies.python.slice(0, 15).map(dep => (
                                <span key={dep.name} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-xs rounded-md border border-blue-100 flex items-center gap-1 group relative">
                                  <span className="font-medium">{dep.name}</span>
                                  <span className="text-[10px] opacity-50">{dep.version}</span>
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                                    {dep.name} {dep.version}
                                  </div>
                                </span>
                              ))}
                              {result.dependencies.python.length > 15 && (
                                <span className="text-xs text-slate-400 self-center">+{result.dependencies.python.length - 15} more</span>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Branches Card */}
              <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-100">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                    <span className="text-indigo-500 font-bold block bg-indigo-50 w-5 h-5 rounded flex items-center justify-center text-[10px]">Y</span>
                    Branches & Commit Counts ({result.branches_count})
                  </h3>
                  
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="text" 
                        placeholder="Filter branches..." 
                        value={branchFilter}
                        onChange={(e) => setBranchFilter(e.target.value)}
                        className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-100 rounded-lg outline-none focus:ring-1 focus:ring-indigo-500 transition-all w-full md:w-40"
                      />
                    </div>
                    <select 
                      value={branchSort}
                      onChange={(e) => setBranchSort(e.target.value as 'name' | 'commits')}
                      className="text-xs bg-slate-50 border border-slate-100 rounded-lg px-2 py-1.5 outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-slate-600"
                    >
                      <option value="commits">Sort by Commits</option>
                      <option value="name">Sort by Name</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredBranches.map(branch => (
                    <div key={branch.name} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex flex-col">
                        <span className="text-sm font-mono font-medium truncate max-w-[150px]">{branch.name}</span>
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Active Branch</span>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-bold text-indigo-600 leading-none block">{branch.commit_count}</span>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Commits</span>
                      </div>
                    </div>
                  ))}
                  {filteredBranches.length === 0 && (
                    <div className="col-span-full py-8 text-center text-slate-400 text-sm italic">
                      No branches match your filter
                    </div>
                  )}
                </div>
              </div>

              {/* Repo Tree Structure Card */}
              <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-100">
                <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Folder size={14} className="text-indigo-500" />
                  Repository Tree Structure
                </h3>
                <div className="bg-slate-50 rounded-xl border border-slate-100 p-4 max-h-[500px] overflow-y-auto custom-scrollbar">
                  <TreeItem node={result.tree_structure} />
                </div>
              </div>

              {/* DevOps Card */}
              <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-100 overflow-hidden">
                <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Activity size={14} className="text-indigo-500" />
                  CI/CD Pipeline Visualization
                </h3>
                
                <PipelineFlow devops={result.devops} />

                <div className="mt-6 pt-6 border-t border-slate-50">
                  <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-4 flex items-center gap-2">
                    <ShieldCheck size={14} /> Tools & Infrastructure Details
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
                    {Object.entries(result.devops).map(([key, detected]) => (
                      <div 
                        key={key} 
                        className={`p-3 rounded-xl border transition-all text-center ${
                          detected 
                          ? 'bg-emerald-50 border-emerald-100 text-emerald-700 shadow-sm shadow-emerald-50' 
                          : 'bg-slate-50 border-slate-100 text-slate-400 grayscale opacity-60'
                        }`}
                      >
                        <p className="text-[9px] font-bold uppercase mb-1 truncate">{key.replace('_Symbol', '').replace('_', ' ')}</p>
                        <p className="text-[11px] font-medium leading-none">{detected ? 'Active' : 'N/A'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!result && !loading && !error && (
          <div className="text-center py-20 text-slate-400">
            <Github size={48} className="mx-auto mb-4 opacity-10" />
            <p>Paste a repo URL above to start the analysis</p>
          </div>
        )}
      </div>
    </div >
  );
}
