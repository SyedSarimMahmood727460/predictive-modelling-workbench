export type ParameterType = "integer" | "float" | "boolean";

export interface ParameterSpec {
  key: string;
  label: string;
  type: ParameterType;
  description: string;
  defaultValue: number | boolean;
  min?: number;
  max?: number;
  step?: number;
}

export interface ModelSpec {
  id: string;
  name: string;
  summary: string;
  description: string;
  parameterSpecs: ParameterSpec[];
}

export interface RunConfig {
  testSize: number;
  randomState: number;
  windowMinutes: number;
  predictionSampleSize: number;
  shuffleSplit: boolean;
}

export interface DatasetSummary {
  id: string;
  name: string;
  description: string;
  fileCount: number;
  downloadUrl: string;
}

export interface DatasetFile {
  name: string;
  sizeBytes: number;
}

export interface PreviewRow {
  ticks: string;
  value: string;
}

export interface FilePreviewResponse {
  datasetId: string;
  fileName: string;
  rowCountApprox: number;
  preview: PreviewRow[];
  minValue: number | null;
  maxValue: number | null;
}

export interface ModelRunResult {
  runConfig: RunConfig;
  dataset: {
    rowsAfterMerge: number;
    columnsAfterMerge: number;
    rowsAfterFeatures: number;
    columnsAfterFeatures: number;
    trainRows: number;
    testRows: number;
    featureCount: number;
    interval: string;
    targetName: string;
    trainRatio: number;
    testRatio: number;
    targetMean: number;
    targetStd: number;
    targetMin: number;
    targetMax: number;
  };
  model: {
    id: string;
    displayName: string;
    parameters: Record<string, number | boolean>;
    trainingSeconds: number;
  };
  metrics: {
    trainRmse: number;
    testRmse: number;
    trainMae: number;
    testMae: number;
    trainR2: number;
    testR2: number;
    generalizationGapR2: number;
  };
  residuals: {
    mean: number;
    std: number;
    maxAbs: number;
  };
  learningCurve: {
    trainSizesPercent: number[];
    trainRmse: number[];
    testRmse: number[];
  };
  featureImportance: Array<{
    feature: string;
    score: number;
  }>;
  predictions: Array<{
    actual: number;
    predicted: number;
    residual: number;
  }>;
}
