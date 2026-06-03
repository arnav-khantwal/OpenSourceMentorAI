export interface RepositorySummary {
  projectPurpose: string;
  technologies: string[];
  architectureExplanation: string;
  dataFlowDescription: string;
}

export interface DirectoryItem {
  path: string;
  description: string;
}

export interface FirstContribution {
  issueTitle: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  requiredKnowledge: string[];
  likelyFiles: string[];
  estimatedEffort: string;
  explanation: string;
}

export interface ImplementationStep {
  stepNumber: number;
  title: string;
  tasks: string[];
  verification: string[];
}

export interface StudyResource {
  topic: string;
  studyGuide: string;
  example: string;
}

export interface PullRequestTemplate {
  summary: string;
  proposedSolution: string;
  modifiedFiles: string[];
  risksAndEdgeCases: string[];
  markdownDraft: string;
}

export interface AnalysisResponse {
  rawMarkdown: string; // The full requested markdown structure
  summary: RepositorySummary;
  directories: DirectoryItem[];
  firstContribution: FirstContribution;
  implementationPlan: ImplementationStep[];
  learningResources: StudyResource[];
  pullRequestDraft: PullRequestTemplate;
}

export interface SavedAnalysis {
  id: string;
  repoName: string;
  repoOwner: string;
  timestamp: string;
  data: AnalysisResponse;
  originalInputs: {
    repoUrl?: string;
    readme?: string;
    structure?: string;
    issues?: string;
  };
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}
