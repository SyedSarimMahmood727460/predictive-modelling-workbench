"use client";

import { ModelRunResult } from "@/lib/types";

interface Point {
  x: number;
  y: number;
}

function clampMinMax(values: number[], fallbackMin = 0, fallbackMax = 1) {
  if (!values.length) {
    return { min: fallbackMin, max: fallbackMax };
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) {
    return { min: min - 0.5, max: max + 0.5 };
  }
  return { min, max };
}

function buildPolyline(
  points: Point[],
  width: number,
  height: number,
  padding: { top: number; right: number; bottom: number; left: number },
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number
) {
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  return points
    .map((point) => {
      const xRatio = (point.x - xMin) / (xMax - xMin || 1);
      const yRatio = (point.y - yMin) / (yMax - yMin || 1);
      const x = padding.left + xRatio * innerW;
      const y = height - padding.bottom - yRatio * innerH;
      return `${x},${y}`;
    })
    .join(" ");
}

function PerformanceBars({ result }: { result: ModelRunResult }) {
  const width = 440;
  const height = 260;
  const padding = { top: 24, right: 18, bottom: 42, left: 46 };

  const bars = [
    { label: "Train R2", value: result.metrics.trainR2, color: "#b45309" },
    { label: "Test R2", value: result.metrics.testR2, color: "#0f766e" }
  ];
  const yMax = Math.max(1, ...bars.map((item) => item.value + 0.05));

  const chartWidth = width - padding.left - padding.right;
  const barSlotWidth = chartWidth / bars.length;
  const barWidth = barSlotWidth * 0.56;

  return (
    <figure className="chart-card">
      <figcaption className="chart-title">Train/Test R2 Comparison</figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Bar chart comparing train and test R2 scores"
      >
        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={height - padding.bottom}
          stroke="#9ca3af"
          strokeWidth="1"
        />
        <line
          x1={padding.left}
          y1={height - padding.bottom}
          x2={width - padding.right}
          y2={height - padding.bottom}
          stroke="#9ca3af"
          strokeWidth="1"
        />
        {bars.map((item, index) => {
          const x = padding.left + index * barSlotWidth + (barSlotWidth - barWidth) / 2;
          const valueHeight =
            ((item.value - 0) / (yMax - 0 || 1)) * (height - padding.top - padding.bottom);
          const y = height - padding.bottom - valueHeight;

          return (
            <g key={item.label}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={valueHeight}
                rx={7}
                fill={item.color}
                opacity={0.88}
              />
              <text
                x={x + barWidth / 2}
                y={height - padding.bottom + 18}
                textAnchor="middle"
                fontSize="11"
                fill="#4b5563"
              >
                {item.label}
              </text>
              <text
                x={x + barWidth / 2}
                y={Math.max(y - 6, padding.top + 10)}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#111827"
              >
                {(item.value * 100).toFixed(2)}%
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function LearningCurveChart({ result }: { result: ModelRunResult }) {
  const width = 560;
  const height = 300;
  const padding = { top: 24, right: 20, bottom: 44, left: 54 };

  const curve = result.learningCurve ?? {
    trainSizesPercent: [],
    trainRmse: [],
    testRmse: []
  };
  const x = curve.trainSizesPercent;
  const train = curve.trainRmse;
  const test = curve.testRmse;
  const pointsTrain = x.map((value, index) => ({ x: value, y: train[index] ?? 0 }));
  const pointsTest = x.map((value, index) => ({ x: value, y: test[index] ?? 0 }));
  const yRange = clampMinMax([...train, ...test], 0, 1);
  const xRange = clampMinMax(x, 0, 100);

  const trainPath = buildPolyline(
    pointsTrain,
    width,
    height,
    padding,
    xRange.min,
    xRange.max,
    yRange.min,
    yRange.max
  );
  const testPath = buildPolyline(
    pointsTest,
    width,
    height,
    padding,
    xRange.min,
    xRange.max,
    yRange.min,
    yRange.max
  );

  return (
    <figure className="chart-card">
      <figcaption className="chart-title">Learning Curve (RMSE)</figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Line chart of train and test RMSE across training data percentages"
      >
        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={height - padding.bottom}
          stroke="#9ca3af"
          strokeWidth="1"
        />
        <line
          x1={padding.left}
          y1={height - padding.bottom}
          x2={width - padding.right}
          y2={height - padding.bottom}
          stroke="#9ca3af"
          strokeWidth="1"
        />

        <polyline
          points={trainPath}
          fill="none"
          stroke="#b45309"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <polyline
          points={testPath}
          fill="none"
          stroke="#0f766e"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {pointsTrain.map((point, index) => {
          const xRatio = (point.x - xRange.min) / (xRange.max - xRange.min || 1);
          const yRatio = (point.y - yRange.min) / (yRange.max - yRange.min || 1);
          const cx = padding.left + xRatio * (width - padding.left - padding.right);
          const cy = height - padding.bottom - yRatio * (height - padding.top - padding.bottom);
          return <circle key={`t-${index}`} cx={cx} cy={cy} r="3.1" fill="#b45309" />;
        })}

        {pointsTest.map((point, index) => {
          const xRatio = (point.x - xRange.min) / (xRange.max - xRange.min || 1);
          const yRatio = (point.y - yRange.min) / (yRange.max - yRange.min || 1);
          const cx = padding.left + xRatio * (width - padding.left - padding.right);
          const cy = height - padding.bottom - yRatio * (height - padding.top - padding.bottom);
          return <circle key={`e-${index}`} cx={cx} cy={cy} r="3.1" fill="#0f766e" />;
        })}

        <text x={padding.left + 6} y={padding.top + 10} fontSize="11" fill="#b45309">
          Train RMSE
        </text>
        <text x={padding.left + 92} y={padding.top + 10} fontSize="11" fill="#0f766e">
          Test RMSE
        </text>
      </svg>
    </figure>
  );
}

function ActualVsPredictedChart({ result }: { result: ModelRunResult }) {
  const width = 560;
  const height = 320;
  const padding = { top: 24, right: 20, bottom: 48, left: 56 };
  const points = result.predictions.map((item) => ({
    x: item.actual,
    y: item.predicted
  }));
  const domain = clampMinMax(
    points.flatMap((item) => [item.x, item.y]),
    0,
    1
  );

  const toSvg = (value: number) =>
    padding.left +
    ((value - domain.min) / (domain.max - domain.min || 1)) *
      (width - padding.left - padding.right);
  const toSvgY = (value: number) =>
    height -
    padding.bottom -
    ((value - domain.min) / (domain.max - domain.min || 1)) *
      (height - padding.top - padding.bottom);

  const diagonalStart = `${toSvg(domain.min)},${toSvgY(domain.min)}`;
  const diagonalEnd = `${toSvg(domain.max)},${toSvgY(domain.max)}`;

  return (
    <figure className="chart-card">
      <figcaption className="chart-title">Actual vs Predicted</figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Scatter chart of actual versus predicted values"
      >
        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={height - padding.bottom}
          stroke="#9ca3af"
          strokeWidth="1"
        />
        <line
          x1={padding.left}
          y1={height - padding.bottom}
          x2={width - padding.right}
          y2={height - padding.bottom}
          stroke="#9ca3af"
          strokeWidth="1"
        />
        <line
          x1={Number(diagonalStart.split(",")[0])}
          y1={Number(diagonalStart.split(",")[1])}
          x2={Number(diagonalEnd.split(",")[0])}
          y2={Number(diagonalEnd.split(",")[1])}
          stroke="#b45309"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        {points.map((point, index) => (
          <circle
            key={`scatter-${index}`}
            cx={toSvg(point.x)}
            cy={toSvgY(point.y)}
            r="3.2"
            fill="#0f766e"
            opacity="0.72"
          />
        ))}
      </svg>
    </figure>
  );
}

export function RunCharts({ result }: { result: ModelRunResult }) {
  return (
    <section className="chart-grid" aria-label="Run charts">
      <PerformanceBars result={result} />
      <LearningCurveChart result={result} />
      <ActualVsPredictedChart result={result} />
    </section>
  );
}
