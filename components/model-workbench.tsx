"use client";

import { useEffect, useMemo, useState } from "react";

import { RunCharts } from "@/components/run-charts";
import { ModelRunResult, ModelSpec, RunConfig } from "@/lib/types";

interface ModelsResponse {
  models: ModelSpec[];
  runConfigDefaults?: RunConfig;
}

interface RunResponse {
  result: ModelRunResult;
}

function formatMetric(value: number, digits = 4): string {
  return Number.isFinite(value) ? value.toFixed(digits) : "-";
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) {
    return "-";
  }
  if (seconds < 1) {
    return `${(seconds * 1000).toFixed(0)} ms`;
  }
  return `${seconds.toFixed(2)} s`;
}

function safeNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const DEFAULT_RUN_CONFIG: RunConfig = {
  testSize: 0.2,
  randomState: 42,
  windowMinutes: 60,
  predictionSampleSize: 30,
  shuffleSplit: true
};

export function ModelWorkbench() {
  const [models, setModels] = useState<ModelSpec[]>([]);
  const [selectedModelId, setSelectedModelId] = useState("");
  const [paramValues, setParamValues] = useState<Record<string, number | boolean>>(
    {}
  );
  const [runConfig, setRunConfig] = useState<RunConfig>(DEFAULT_RUN_CONFIG);
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ModelRunResult | null>(null);

  useEffect(() => {
    const loadModels = async () => {
      setIsLoadingModels(true);
      setErrorMessage(null);

      try {
        const response = await fetch("/api/models");
        if (!response.ok) {
          throw new Error("Unable to load model catalog.");
        }

        const payload = (await response.json()) as ModelsResponse;
        setModels(payload.models);
        if (payload.runConfigDefaults) {
          setRunConfig(payload.runConfigDefaults);
        }

        if (payload.models.length > 0) {
          const first = payload.models[0];
          setSelectedModelId(first.id);
          const defaults = Object.fromEntries(
            first.parameterSpecs.map((item) => [item.key, item.defaultValue])
          );
          setParamValues(defaults);
        }
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Unknown error.");
      } finally {
        setIsLoadingModels(false);
      }
    };

    void loadModels();
  }, []);

  const selectedModel = useMemo(
    () => models.find((item) => item.id === selectedModelId),
    [models, selectedModelId]
  );

  useEffect(() => {
    if (!selectedModel) {
      return;
    }

    setParamValues((previous) => {
      const merged: Record<string, number | boolean> = {};
      for (const param of selectedModel.parameterSpecs) {
        merged[param.key] =
          previous[param.key] !== undefined ? previous[param.key] : param.defaultValue;
      }
      return merged;
    });
  }, [selectedModel]);

  const runModel = async () => {
    if (!selectedModel) {
      return;
    }

    setIsRunning(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/model/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId: selectedModel.id,
          params: paramValues,
          runConfig
        })
      });

      const payload = (await response.json()) as RunResponse | { error: string };
      if (!response.ok || !("result" in payload)) {
        const message = "error" in payload ? payload.error : "Model run failed.";
        throw new Error(message);
      }

      setResult(payload.result);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unknown error.");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="storefront-layout" aria-live="polite">
      <section className="workbench-grid">
        <article className="card catalog-card">
          <h2>Model Showcase</h2>
          <p className="section-copy">
            Select one model card. The backend will execute only the selected model.
          </p>

          {isLoadingModels ? (
            <p>Loading catalog...</p>
          ) : (
            <div className="catalog-grid" role="list" aria-label="Available models">
              {models.map((model) => {
                const isSelected = model.id === selectedModelId;
                return (
                  <button
                    type="button"
                    key={model.id}
                    className={`product-card ${isSelected ? "is-selected" : ""}`}
                    onClick={() => setSelectedModelId(model.id)}
                    aria-pressed={isSelected}
                  >
                    <div className="product-head">
                      <h3>{model.name}</h3>
                      <span className="stock-pill">Ready</span>
                    </div>
                    <p className="product-summary">{model.summary}</p>
                    <p className="product-description">{model.description}</p>
                    <div className="product-foot">
                      <span className="type-chip">ML Model</span>
                      {isSelected ? <span className="selected-chip">Selected</span> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </article>

        <article className="card config-card">
          <h2>Run Configuration</h2>
          <p className="section-copy">
            Configure selected model parameters and execution settings.
          </p>

          {selectedModel ? (
            <div className="selection-highlight" aria-label="Selected model card">
              <p className="meta">Selected model</p>
              <h3>{selectedModel.name}</h3>
              <p>{selectedModel.summary}</p>
            </div>
          ) : null}

          {selectedModel?.parameterSpecs.length ? (
            <fieldset className="param-grid">
              <legend>Model parameters</legend>
              {selectedModel.parameterSpecs.map((param) => (
                <div className="param-row" key={param.key}>
                  <label className="field-label" htmlFor={param.key}>
                    {param.label}
                  </label>
                  {param.type === "boolean" ? (
                    <label className="toggle-wrap">
                      <input
                        id={param.key}
                        type="checkbox"
                        checked={Boolean(paramValues[param.key])}
                        onChange={(event) =>
                          setParamValues((previous) => ({
                            ...previous,
                            [param.key]: event.target.checked
                          }))
                        }
                      />
                      <span>{Boolean(paramValues[param.key]) ? "Enabled" : "Disabled"}</span>
                    </label>
                  ) : (
                    <input
                      id={param.key}
                      className="field-input"
                      type="number"
                      min={param.min}
                      max={param.max}
                      step={param.step ?? (param.type === "integer" ? 1 : 0.001)}
                      value={safeNumber(paramValues[param.key], Number(param.defaultValue))}
                      onChange={(event) =>
                        setParamValues((previous) => {
                          const next = Number(event.target.value);
                          if (!Number.isFinite(next)) {
                            return previous;
                          }
                          return {
                            ...previous,
                            [param.key]: param.type === "integer" ? Math.round(next) : next
                          };
                        })
                      }
                    />
                  )}
                  <p className="hint">{param.description}</p>
                </div>
              ))}
            </fieldset>
          ) : null}

          <fieldset className="param-grid">
            <legend>Execution settings</legend>

            <div className="param-row">
              <label className="field-label" htmlFor="test-size-range">
                Test split ratio ({formatPercent(runConfig.testSize)})
              </label>
              <input
                id="test-size-range"
                className="field-input"
                type="range"
                min={0.05}
                max={0.45}
                step={0.01}
                value={runConfig.testSize}
                onChange={(event) =>
                  setRunConfig((previous) => ({
                    ...previous,
                    testSize: Number(event.target.value)
                  }))
                }
              />
              <p className="hint">
                Train ratio auto-adjusts to {formatPercent(1 - runConfig.testSize)}.
              </p>
            </div>

            <div className="param-row">
              <label className="field-label" htmlFor="random-state-input">
                Random seed
              </label>
              <input
                id="random-state-input"
                className="field-input"
                type="number"
                min={0}
                max={999999}
                step={1}
                value={runConfig.randomState}
                onChange={(event) =>
                  setRunConfig((previous) => {
                    const next = Number(event.target.value);
                    if (!Number.isFinite(next)) {
                      return previous;
                    }
                    return {
                      ...previous,
                      randomState: Math.max(0, Math.min(999999, Math.round(next)))
                    };
                  })
                }
              />
              <p className="hint">Controls split/model reproducibility.</p>
            </div>

            <div className="param-row">
              <label className="field-label" htmlFor="window-minutes-select">
                Aggregation window
              </label>
              <select
                id="window-minutes-select"
                className="field-input"
                value={runConfig.windowMinutes}
                onChange={(event) =>
                  setRunConfig((previous) => ({
                    ...previous,
                    windowMinutes: Number(event.target.value)
                  }))
                }
              >
                {[15, 30, 60, 120, 180, 240].map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} minutes
                  </option>
                ))}
              </select>
              <p className="hint">Defines time bucket used in feature aggregation.</p>
            </div>

            <div className="param-row">
              <label className="field-label" htmlFor="prediction-sample-size">
                Prediction sample size
              </label>
              <input
                id="prediction-sample-size"
                className="field-input"
                type="number"
                min={5}
                max={150}
                step={1}
                value={runConfig.predictionSampleSize}
                onChange={(event) =>
                  setRunConfig((previous) => {
                    const next = Number(event.target.value);
                    if (!Number.isFinite(next)) {
                      return previous;
                    }
                    return {
                      ...previous,
                      predictionSampleSize: Math.max(5, Math.min(150, Math.round(next)))
                    };
                  })
                }
              />
              <p className="hint">How many test predictions to return in result table.</p>
            </div>

            <div className="param-row">
              <label className="field-label" htmlFor="shuffle-split-toggle">
                Shuffle data before split
              </label>
              <label className="toggle-wrap">
                <input
                  id="shuffle-split-toggle"
                  type="checkbox"
                  checked={runConfig.shuffleSplit}
                  onChange={(event) =>
                    setRunConfig((previous) => ({
                      ...previous,
                      shuffleSplit: event.target.checked
                    }))
                  }
                />
                <span>{runConfig.shuffleSplit ? "Enabled" : "Disabled"}</span>
              </label>
            </div>
          </fieldset>

          <button
            className="action-button run-button"
            type="button"
            onClick={() => void runModel()}
            disabled={isRunning || !selectedModel}
          >
            {isRunning ? "Running model..." : "Run Selected Model"}
          </button>
        </article>
      </section>

      <article className="card result-card">
        <h2>Run Results</h2>
        {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}

        {!result ? (
          <p className="section-copy">
            Results appear here after you run a selected model.
          </p>
        ) : (
          <>
            <div className="metric-grid">
              <div className="metric-card">
                <span>Test R2</span>
                <strong>{formatPercent(result.metrics.testR2)}</strong>
              </div>
              <div className="metric-card">
                <span>Train R2</span>
                <strong>{formatPercent(result.metrics.trainR2)}</strong>
              </div>
              <div className="metric-card">
                <span>Test RMSE</span>
                <strong>{formatMetric(result.metrics.testRmse)}</strong>
              </div>
              <div className="metric-card">
                <span>Train RMSE</span>
                <strong>{formatMetric(result.metrics.trainRmse)}</strong>
              </div>
              <div className="metric-card">
                <span>Test MAE</span>
                <strong>{formatMetric(result.metrics.testMae)}</strong>
              </div>
              <div className="metric-card">
                <span>Train MAE</span>
                <strong>{formatMetric(result.metrics.trainMae)}</strong>
              </div>
              <div className="metric-card">
                <span>Generalization gap (R2)</span>
                <strong>{formatMetric(result.metrics.generalizationGapR2)}</strong>
              </div>
            </div>

            <RunCharts result={result} />

            <div className="split-columns">
              <section>
                <h3>Run metadata</h3>
                <ul className="details-list">
                  <li>Model: {result.model.displayName}</li>
                  <li>Interval: {result.dataset.interval}</li>
                  <li>Training time: {formatDuration(result.model.trainingSeconds)}</li>
                  <li>Rows after merge: {result.dataset.rowsAfterMerge}</li>
                  <li>Rows after features: {result.dataset.rowsAfterFeatures}</li>
                  <li>
                    Train/Test: {result.dataset.trainRows}/{result.dataset.testRows}
                  </li>
                  <li>
                    Train/Test ratio: {formatPercent(result.dataset.trainRatio)} /{" "}
                    {formatPercent(result.dataset.testRatio)}
                  </li>
                  <li>Feature count: {result.dataset.featureCount}</li>
                </ul>
              </section>

              <section>
                <h3>Residual profile</h3>
                <ul className="details-list">
                  <li>Mean: {formatMetric(result.residuals.mean)}</li>
                  <li>Std: {formatMetric(result.residuals.std)}</li>
                  <li>Max absolute: {formatMetric(result.residuals.maxAbs)}</li>
                </ul>
              </section>
            </div>

            <div className="split-columns">
              <section>
                <h3>Applied run settings</h3>
                <ul className="details-list">
                  <li>Window: {result.runConfig.windowMinutes} minutes</li>
                  <li>Random seed: {result.runConfig.randomState}</li>
                  <li>
                    Split ratio: {formatPercent(1 - result.runConfig.testSize)} train /{" "}
                    {formatPercent(result.runConfig.testSize)} test
                  </li>
                  <li>Shuffle split: {result.runConfig.shuffleSplit ? "Yes" : "No"}</li>
                  <li>Prediction sample size: {result.runConfig.predictionSampleSize}</li>
                </ul>
              </section>

              <section>
                <h3>Target profile</h3>
                <ul className="details-list">
                  <li>Mean: {formatMetric(result.dataset.targetMean)}</li>
                  <li>Std: {formatMetric(result.dataset.targetStd)}</li>
                  <li>Min: {formatMetric(result.dataset.targetMin)}</li>
                  <li>Max: {formatMetric(result.dataset.targetMax)}</li>
                </ul>
              </section>
            </div>

            <section>
              <h3>Top feature influence</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Feature</th>
                      <th>Importance score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.featureImportance.slice(0, 10).map((item) => (
                      <tr key={item.feature}>
                        <td>{item.feature}</td>
                        <td>{formatMetric(item.score, 6)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h3>Test prediction sample</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Actual</th>
                      <th>Predicted</th>
                      <th>Residual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.predictions.slice(0, 15).map((entry, index) => (
                      <tr key={`${index}-${entry.actual}`}>
                        <td>{formatMetric(entry.actual)}</td>
                        <td>{formatMetric(entry.predicted)}</td>
                        <td>{formatMetric(entry.residual)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </article>
    </div>
  );
}
