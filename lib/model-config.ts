import { ModelSpec, RunConfig } from "@/lib/types";

export const MODEL_SPECS: ModelSpec[] = [
  {
    id: "linear_regression",
    name: "Linear Regression",
    summary: "Fast and interpretable baseline.",
    description:
      "Fits a direct linear relationship between features and target.",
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
    summary: "L2-regularized linear regression.",
    description:
      "Adds L2 penalty to stabilize coefficients with correlated features.",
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
    summary: "L1-regularized sparse linear regression.",
    description:
      "Adds L1 penalty and can shrink weaker coefficients toward zero.",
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
    id: "elastic_net",
    name: "Elastic Net Regression",
    summary: "Blend of L1 and L2 regularization.",
    description:
      "Combines Lasso and Ridge behavior for balanced shrinkage and sparsity.",
    parameterSpecs: [
      {
        key: "alpha",
        label: "Alpha",
        type: "float",
        defaultValue: 0.01,
        min: 0.0001,
        max: 5,
        step: 0.0001,
        description: "Overall regularization strength."
      },
      {
        key: "l1_ratio",
        label: "L1 ratio",
        type: "float",
        defaultValue: 0.5,
        min: 0.01,
        max: 0.99,
        step: 0.01,
        description: "0 is mostly Ridge, 1 is mostly Lasso."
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
    id: "bayesian_ridge",
    name: "Bayesian Ridge Regression",
    summary: "Probabilistic linear regression with regularization priors.",
    description:
      "Linear model with Bayesian estimation and uncertainty-aware shrinkage.",
    parameterSpecs: [
      {
        key: "fit_intercept",
        label: "Fit intercept",
        type: "boolean",
        defaultValue: true,
        description: "Enable or disable intercept fitting."
      },
      {
        key: "alpha_1",
        label: "Alpha 1",
        type: "float",
        defaultValue: 0.000001,
        min: 0.0000001,
        max: 0.01,
        step: 0.0000001,
        description: "Gamma prior shape for noise precision."
      },
      {
        key: "alpha_2",
        label: "Alpha 2",
        type: "float",
        defaultValue: 0.000001,
        min: 0.0000001,
        max: 0.01,
        step: 0.0000001,
        description: "Gamma prior inverse scale for noise precision."
      },
      {
        key: "lambda_1",
        label: "Lambda 1",
        type: "float",
        defaultValue: 0.000001,
        min: 0.0000001,
        max: 0.01,
        step: 0.0000001,
        description: "Gamma prior shape for weight precision."
      },
      {
        key: "lambda_2",
        label: "Lambda 2",
        type: "float",
        defaultValue: 0.000001,
        min: 0.0000001,
        max: 0.01,
        step: 0.0000001,
        description: "Gamma prior inverse scale for weight precision."
      }
    ]
  },
  {
    id: "huber_regression",
    name: "Huber Regressor",
    summary: "Robust linear model for outlier-heavy data.",
    description:
      "Uses Huber loss to reduce sensitivity to extreme residuals.",
    parameterSpecs: [
      {
        key: "epsilon",
        label: "Epsilon",
        type: "float",
        defaultValue: 1.35,
        min: 1.05,
        max: 3,
        step: 0.01,
        description: "Outlier transition threshold."
      },
      {
        key: "alpha",
        label: "Alpha",
        type: "float",
        defaultValue: 0.0001,
        min: 0.000001,
        max: 0.1,
        step: 0.000001,
        description: "L2 regularization strength."
      },
      {
        key: "max_iter",
        label: "Max iterations",
        type: "integer",
        defaultValue: 200,
        min: 50,
        max: 2000,
        step: 10,
        description: "Optimization iteration limit."
      }
    ]
  },
  {
    id: "decision_tree",
    name: "Decision Tree Regressor",
    summary: "Fast nonlinear tree model.",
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
    summary: "Bagged tree ensemble with strong generalization.",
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
    id: "extra_trees",
    name: "Extra Trees Regressor",
    summary: "Highly randomized tree ensemble.",
    description:
      "Like random forest, but with more random splits for variance reduction.",
    parameterSpecs: [
      {
        key: "n_estimators",
        label: "Number of trees",
        type: "integer",
        defaultValue: 300,
        min: 20,
        max: 800,
        step: 10,
        description: "Higher values improve stability with extra compute cost."
      },
      {
        key: "max_depth",
        label: "Max depth",
        type: "integer",
        defaultValue: 18,
        min: 2,
        max: 60,
        step: 1,
        description: "Maximum depth per tree."
      },
      {
        key: "min_samples_split",
        label: "Min samples split",
        type: "integer",
        defaultValue: 2,
        min: 2,
        max: 30,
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
    summary: "Boosted-tree ensemble with high flexibility.",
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
  },
  {
    id: "hist_gradient_boosting",
    name: "Hist Gradient Boosting Regressor",
    summary: "Histogram-based gradient boosting for efficiency.",
    description:
      "Optimized gradient boosting variant that scales well on larger datasets.",
    parameterSpecs: [
      {
        key: "max_iter",
        label: "Boosting stages",
        type: "integer",
        defaultValue: 300,
        min: 50,
        max: 1000,
        step: 10,
        description: "Number of boosting iterations."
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
        defaultValue: 8,
        min: 2,
        max: 32,
        step: 1,
        description: "Maximum tree depth."
      },
      {
        key: "l2_regularization",
        label: "L2 regularization",
        type: "float",
        defaultValue: 0,
        min: 0,
        max: 5,
        step: 0.001,
        description: "Leaf-value regularization strength."
      }
    ]
  },
  {
    id: "ada_boost",
    name: "AdaBoost Regressor",
    summary: "Adaptive boosting with iterative error correction.",
    description:
      "Builds weak learners sequentially, focusing more on difficult samples.",
    parameterSpecs: [
      {
        key: "n_estimators",
        label: "Boosting stages",
        type: "integer",
        defaultValue: 300,
        min: 20,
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
        max: 1,
        step: 0.001,
        description: "Contribution scaling for each stage."
      }
    ]
  },
  {
    id: "k_neighbors",
    name: "K-Neighbors Regressor",
    summary: "Instance-based local regression.",
    description:
      "Predicts from nearby samples in feature space. Sensitive to scaling and k.",
    parameterSpecs: [
      {
        key: "n_neighbors",
        label: "Neighbors (k)",
        type: "integer",
        defaultValue: 8,
        min: 1,
        max: 100,
        step: 1,
        description: "Number of nearest neighbors to use."
      },
      {
        key: "p",
        label: "Minkowski p",
        type: "integer",
        defaultValue: 2,
        min: 1,
        max: 4,
        step: 1,
        description: "Distance metric power: 1=Manhattan, 2=Euclidean."
      },
      {
        key: "distance_weights",
        label: "Distance weights",
        type: "boolean",
        defaultValue: true,
        description: "Weight closer neighbors more strongly."
      }
    ]
  },
  {
    id: "svr",
    name: "Support Vector Regressor",
    summary: "Kernel-based nonlinear regression.",
    description:
      "Uses an RBF kernel to model nonlinear relationships in feature space.",
    parameterSpecs: [
      {
        key: "c",
        label: "C",
        type: "float",
        defaultValue: 10,
        min: 0.1,
        max: 500,
        step: 0.1,
        description: "Regularization strength (higher = tighter fit)."
      },
      {
        key: "epsilon",
        label: "Epsilon",
        type: "float",
        defaultValue: 0.1,
        min: 0.001,
        max: 1,
        step: 0.001,
        description: "Insensitive error tube width."
      },
      {
        key: "gamma",
        label: "Gamma",
        type: "float",
        defaultValue: 0.1,
        min: 0.0001,
        max: 5,
        step: 0.0001,
        description: "RBF kernel influence range."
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
