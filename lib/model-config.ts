import { ModelSpec, RunConfig } from "@/lib/types";

export const MODEL_SPECS: ModelSpec[] = [
  {
    id: "linear_regression",
    name: "Linear Regression",
    summary: "Strong baseline for quick explainable predictions.",
    description:
      "Fits a linear relationship between features and energy usage. Best used as a transparent baseline.",
    parameterSpecs: [
      {
        key: "fit_intercept",
        label: "Fit intercept",
        type: "boolean",
        defaultValue: true,
        description: "Enable or disable intercept fitting."
      }
    ]
  },
  {
    id: "ridge_regression",
    name: "Ridge Regression",
    summary: "Regularized linear model for more stable behavior.",
    description:
      "Adds L2 regularization to linear regression. Useful when features are correlated.",
    parameterSpecs: [
      {
        key: "alpha",
        label: "Alpha",
        type: "float",
        defaultValue: 1,
        min: 0.001,
        max: 25,
        step: 0.001,
        description: "Regularization strength."
      }
    ]
  },
  {
    id: "lasso_regression",
    name: "Lasso Regression",
    summary: "Linear model with sparsity and feature selection effect.",
    description:
      "Adds L1 regularization to force less useful coefficients toward zero.",
    parameterSpecs: [
      {
        key: "alpha",
        label: "Alpha",
        type: "float",
        defaultValue: 0.01,
        min: 0.0001,
        max: 1,
        step: 0.0001,
        description: "Regularization strength."
      },
      {
        key: "max_iter",
        label: "Max iterations",
        type: "integer",
        defaultValue: 5000,
        min: 500,
        max: 20000,
        step: 100,
        description: "Optimization iteration limit."
      }
    ]
  },
  {
    id: "decision_tree",
    name: "Decision Tree Regressor",
    summary: "Fast nonlinear model, can overfit if unconstrained.",
    description:
      "Builds nonlinear splits over feature space. Hyperparameters control complexity.",
    parameterSpecs: [
      {
        key: "max_depth",
        label: "Max depth",
        type: "integer",
        defaultValue: 12,
        min: 2,
        max: 50,
        step: 1,
        description: "Maximum tree depth."
      },
      {
        key: "min_samples_split",
        label: "Min samples split",
        type: "integer",
        defaultValue: 2,
        min: 2,
        max: 20,
        step: 1,
        description: "Minimum rows needed to split a node."
      },
      {
        key: "min_samples_leaf",
        label: "Min samples leaf",
        type: "integer",
        defaultValue: 1,
        min: 1,
        max: 20,
        step: 1,
        description: "Minimum rows in a leaf node."
      }
    ]
  },
  {
    id: "random_forest",
    name: "Random Forest Regressor",
    summary: "Robust ensemble model with strong generalization.",
    description:
      "Averages many decision trees trained on random subsets of data/features.",
    parameterSpecs: [
      {
        key: "n_estimators",
        label: "Number of trees",
        type: "integer",
        defaultValue: 200,
        min: 20,
        max: 600,
        step: 10,
        description: "Higher values improve stability with extra compute cost."
      },
      {
        key: "max_depth",
        label: "Max depth",
        type: "integer",
        defaultValue: 14,
        min: 2,
        max: 50,
        step: 1,
        description: "Maximum depth per tree."
      },
      {
        key: "min_samples_split",
        label: "Min samples split",
        type: "integer",
        defaultValue: 2,
        min: 2,
        max: 20,
        step: 1,
        description: "Minimum rows needed to split a node."
      },
      {
        key: "min_samples_leaf",
        label: "Min samples leaf",
        type: "integer",
        defaultValue: 1,
        min: 1,
        max: 20,
        step: 1,
        description: "Minimum rows in a leaf node."
      }
    ]
  },
  {
    id: "gradient_boosting",
    name: "Gradient Boosting Regressor",
    summary: "Strong boosted-tree model with high flexibility.",
    description:
      "Sequentially improves weak trees to reduce errors. Sensitive to tuning.",
    parameterSpecs: [
      {
        key: "n_estimators",
        label: "Boosting stages",
        type: "integer",
        defaultValue: 300,
        min: 50,
        max: 1000,
        step: 10,
        description: "Number of boosting stages."
      },
      {
        key: "learning_rate",
        label: "Learning rate",
        type: "float",
        defaultValue: 0.05,
        min: 0.001,
        max: 0.5,
        step: 0.001,
        description: "Stage contribution scaling."
      },
      {
        key: "max_depth",
        label: "Max depth",
        type: "integer",
        defaultValue: 3,
        min: 1,
        max: 12,
        step: 1,
        description: "Depth of each weak learner."
      }
    ]
  }
];

export const DEFAULT_RUN_CONFIG: RunConfig = {
  testSize: 0.2,
  randomState: 42,
  windowMinutes: 60,
  predictionSampleSize: 30,
  shuffleSplit: true
};

export function getModelSpec(modelId: string): ModelSpec | undefined {
  return MODEL_SPECS.find((item) => item.id === modelId);
}

export function sanitizeModelParams(
  modelId: string,
  input: unknown
): Record<string, number | boolean> {
  const spec = getModelSpec(modelId);
  if (!spec) {
    throw new Error(`Unsupported model: ${modelId}`);
  }

  const payload = input && typeof input === "object" ? input : {};
  const record = payload as Record<string, unknown>;

  const sanitized: Record<string, number | boolean> = {};

  for (const item of spec.parameterSpecs) {
    const provided = record[item.key];
    const fallback = item.defaultValue;

    if (item.type === "boolean") {
      sanitized[item.key] =
        typeof provided === "boolean"
          ? provided
          : provided === "true"
            ? true
            : provided === "false"
              ? false
              : Boolean(fallback);
      continue;
    }

    const rawNumber =
      typeof provided === "number"
        ? provided
        : typeof provided === "string"
          ? Number(provided)
          : Number(fallback);

    if (!Number.isFinite(rawNumber)) {
      sanitized[item.key] = Number(fallback);
      continue;
    }

    const min = item.min ?? rawNumber;
    const max = item.max ?? rawNumber;
    const bounded = Math.max(min, Math.min(max, rawNumber));
    const rounded =
      item.type === "integer" ? Math.round(bounded) : Number(bounded.toFixed(6));

    sanitized[item.key] = rounded;
  }

  return sanitized;
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  return fallback;
}

function parseBoundedNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  digits = 6
): number {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : fallback;

  if (!Number.isFinite(numeric)) {
    return fallback;
  }

  const bounded = Math.max(min, Math.min(max, numeric));
  return Number(bounded.toFixed(digits));
}

export function sanitizeRunConfig(input: unknown): RunConfig {
  const payload = input && typeof input === "object" ? input : {};
  const record = payload as Record<string, unknown>;

  const testSize = parseBoundedNumber(
    record.testSize,
    DEFAULT_RUN_CONFIG.testSize,
    0.05,
    0.45,
    3
  );
  const randomState = Math.round(
    parseBoundedNumber(
      record.randomState,
      DEFAULT_RUN_CONFIG.randomState,
      0,
      999_999,
      0
    )
  );
  const windowMinutes = Math.round(
    parseBoundedNumber(
      record.windowMinutes,
      DEFAULT_RUN_CONFIG.windowMinutes,
      15,
      240,
      0
    )
  );
  const predictionSampleSize = Math.round(
    parseBoundedNumber(
      record.predictionSampleSize,
      DEFAULT_RUN_CONFIG.predictionSampleSize,
      5,
      150,
      0
    )
  );
  const shuffleSplit = parseBoolean(
    record.shuffleSplit,
    DEFAULT_RUN_CONFIG.shuffleSplit
  );

  return {
    testSize,
    randomState,
    windowMinutes,
    predictionSampleSize,
    shuffleSplit
  };
}
