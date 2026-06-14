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

export interface SuggestedContribution {
  title: string;
  category: "Documentation Improvement" | "Testing Improvement" | "Developer Experience" | "Refactoring" | "CI/CD Improvement" | "Example or Tutorial Addition";
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  estimatedEffort: string;
  whyItHelps: string;
  likelyFiles: string[];
  stepByStepPlan: string[];
}

export interface Focused30MinPlan {
  taskTitle: string;
  filesToOpen: string[];
  exactSteps: string[];
  whatToAvoid: string[];
  expectedPrTitle: string;
  expectedPrDescription: string;
  completionChecklist: string[];
}

export interface ContributorProfile {
  experienceLevel: "Beginner" | "Intermediate" | "Advanced";
  knownSkills: string;
  timeAvailable: "30 minutes" | "2 hours" | "weekend";
  goal: "first contribution" | "learn codebase" | "fix bug" | "improve docs" | "build portfolio";
  is30MinMode: boolean;
}

export interface AnalysisResponse {
  rawMarkdown: string; // The full requested markdown structure
  summary: RepositorySummary;
  directories: DirectoryItem[];
  firstContribution: FirstContribution;
  implementationPlan: ImplementationStep[];
  learningResources: StudyResource[];
  pullRequestDraft: PullRequestTemplate;
  suggestedContributions?: SuggestedContribution[];
  focused30MinPlan?: Focused30MinPlan;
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
    profile?: ContributorProfile;
  };
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

