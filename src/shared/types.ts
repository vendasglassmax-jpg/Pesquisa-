export type BlockId = 'construtivos' | 'recortados' | 'mercado';

export type QuestionType = 'mcq' | 'open_rubric' | 'structured_market';

export type RubricCriterionKey =
  | 'nome'
  | 'decisor'
  | 'numero'
  | 'prazo'
  | 'proximoPasso';

export interface SellerPreset {
  id: string;
  name: string;
  region: string;
  isCustomOption?: boolean;
}

export interface McqOption {
  id: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface StructuredFieldDef {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  options?: string[];
  rubricTag?: RubricCriterionKey;
  required?: boolean;
}

export interface StructuredRepeatGroup {
  minRows: number;
  maxRows: number;
  rowLabel: string;
  fields: StructuredFieldDef[];
}

export interface QuestionDefinition {
  id: string;
  block: BlockId;
  order: number;
  topicTag: string;
  title: string;
  prompt: string;
  type: QuestionType;
  needsValidation?: boolean;
  validationNote?: string;
  sourceReference: string;
  options?: McqOption[];
  correctOptionId?: 'A' | 'B' | 'C' | 'D';
  expectedAnswer: string;
  explanation: string;
  rubricCriteria?: RubricCriterionKey[];
  openPlaceholder?: string;
  structuredFields?: StructuredFieldDef[];
  repeatGroup?: StructuredRepeatGroup;
}

export interface QuestionAnswerPayload {
  questionId: string;
  selectedOptionId?: 'A' | 'B' | 'C' | 'D' | '';
  openText?: string;
  structuredData?: Record<string, string | number>;
  structuredRows?: Array<Record<string, string | number>>;
}

export interface RubricBreakdown {
  criterion: RubricCriterionKey;
  label: string;
  met: boolean;
  detail: string;
}

export interface QuestionEvaluationResult {
  questionId: string;
  block: BlockId;
  topicTag: string;
  title: string;
  type: QuestionType;
  score: number; // 0 to 10
  maxScore: number; // 10
  isCorrect?: boolean;
  selectedOptionId?: string;
  correctOptionId?: string;
  expectedAnswer: string;
  explanation: string;
  needsValidation: boolean;
  rubricBreakdown?: RubricBreakdown[];
  missingRubricItems?: string[];
  managerOverrideScore?: number | null;
  managerComment?: string;
}

export interface SubmissionRecord {
  id: string;
  sellerId: string;
  sellerName: string;
  region: string;
  isCustomSeller: boolean;
  startedAt: string;
  submittedAt: string;
  durationSeconds: number;
  answers: Record<string, QuestionAnswerPayload>;
  evaluations: QuestionEvaluationResult[];
  scoreConstrutivos: number;
  scoreRecortados: number;
  scoreMercado: number;
  scoreGeral: number;
  managerNotes: string;
  status?: 'submitted' | 'calibrated';
  isTestSimulation?: boolean;
}

export interface SubmissionReceipt {
  id: string;
  sellerName: string;
  region: string;
  submittedAt: string;
  durationSeconds: number;
}

export interface RetakeAuthorization {
  sellerKey: string;
  sellerName: string;
  authorizedAt: string;
}

export interface ActionPlanItem {
  id: string;
  scope: string; // 'team' or sellerId
  sellerName: string;
  gapTopic: string;
  actionDescription: string;
  responsible: string;
  deadline: string;
  currentStage: 'nota_3' | 'meta_6' | 'meta_7_8';
  status: 'pendente' | 'em_andamento' | 'concluido';
  updatedAt: string;
}

export interface QuestionValidationOverride {
  questionId: string;
  validatedExpectedAnswer: string;
  validatedByManager: boolean;
  managerNote: string;
  updatedAt: string;
}
