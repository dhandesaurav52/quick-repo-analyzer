import React from 'react';
import { motion } from 'motion/react';
import { GitBranch, Box, Server, ShieldCheck, Activity, Cpu, Cloud, Workflow } from 'lucide-react';

interface PipelineFlowProps {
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

export const PipelineFlow = ({ devops }: PipelineFlowProps) => {
  const hasCI = devops.github_actions || devops.jenkins || devops.gitlab_ci || devops.circleci || devops.travisci;
  
  const steps = [
    {
      id: 'git',
      label: 'Source',
      icon: <GitBranch className="text-indigo-600" />,
      active: true,
      description: 'Code pushed to repository'
    },
    {
      id: 'ci',
      label: 'CI Pipeline',
      icon: <Workflow className={hasCI ? "text-blue-600" : "text-slate-300"} />,
      active: hasCI,
      description: devops.github_actions ? 'GitHub Actions' : 
                   devops.gitlab_ci ? 'GitLab CI' :
                   devops.jenkins ? 'Jenkins CI' :
                   devops.circleci ? 'CircleCI' :
                   devops.travisci ? 'Travis CI' : 'None detected'
    },
    {
      id: 'build',
      label: 'Containerize',
      icon: <Box className={devops.docker ? "text-cyan-600" : "text-slate-300"} />,
      active: devops.docker,
      description: devops.docker ? 'Docker Image' : 'No Dockerfile'
    },
    {
      id: 'iac',
      label: 'Infrastructure',
      icon: <ShieldCheck className={devops.terraform ? "text-purple-600" : "text-slate-300"} />,
      active: devops.terraform,
      description: devops.terraform ? 'Terraform Files' : 'Manual / No IaC'
    },
    {
      id: 'deploy',
      label: 'Deployment',
      icon: <Cloud className={devops.kubernetes ? "text-emerald-600" : "text-slate-300"} />,
      active: devops.kubernetes,
      description: devops.kubernetes ? 'Kubernetes / Cloud' : 'Standard Hosting'
    }
  ];

  return (
    <div className="w-full py-8 overflow-x-auto custom-scrollbar">
      <div className="flex items-center justify-between min-w-[700px] px-4">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            {/* Step Node */}
            <div className="flex flex-col items-center gap-3 relative z-10">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.1 }}
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transition-colors ${
                  step.active 
                  ? 'bg-white border-2 border-indigo-100 shadow-indigo-50 text-indigo-600' 
                  : 'bg-slate-50 border-2 border-slate-100 text-slate-300 grayscale'
                }`}
              >
                {React.cloneElement(step.icon as React.ReactElement, { size: 28 })}
              </motion.div>
              <div className="text-center">
                <p className={`text-sm font-bold tracking-tight ${step.active ? 'text-slate-900' : 'text-slate-400'}`}>
                  {step.label}
                </p>
                <p className="text-[10px] text-slate-400 whitespace-nowrap">
                  {step.description}
                </p>
              </div>
            </div>

            {/* Connector Arrow */}
            {index < steps.length - 1 && (
              <div className="flex-1 px-4 relative h-1 bg-slate-100 rounded-full mx-2 mb-8">
                {step.active && steps[index + 1].active && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 0.8, delay: index * 0.1 }}
                    className="absolute inset-0 bg-indigo-500 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.5)]"
                  >
                    <motion.div
                      animate={{ x: ['-10%', '110%'] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                      className="absolute top-0 h-full w-4 bg-white/50 blur-sm"
                    />
                  </motion.div>
                )}
                <div className="absolute -top-1.5 -right-1">
                  <div className={`border-t-4 border-l-4 w-2 h-2 rotate-[135deg] ${
                    step.active && steps[index + 1].active ? 'border-indigo-500' : 'border-slate-200'
                  }`} />
                </div>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
