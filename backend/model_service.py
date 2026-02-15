import argparse
import hashlib
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
import pandas as pd
from sklearn.ensemble import (
    AdaBoostRegressor,
    ExtraTreesRegressor,
    GradientBoostingRegressor,
    HistGradientBoostingRegressor,
    RandomForestRegressor,
)
from sklearn.impute import SimpleImputer
from sklearn.linear_model import (
    BayesianRidge,
    ElasticNet,
    HuberRegressor,
    Lasso,
    LinearRegression,
    Ridge,
)
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVR
from sklearn.tree import DecisionTreeRegressor


DOTNET_TICKS_AT_UNIX_EPOCH = 621355968000000000

FILE_MAP = {
    "fuelDensity.csv": "fuelDensity",
    "fuelTemp.csv": "fuelTemp",
    "fuelVolumeFlowRate.csv": "fuelVolumeFlowRate",
    "inclinometer-raw.csv": "inclinometer_raw",
    "latitude.csv": "latitude",
    "level1median.csv": "level1median",
    "level2median.csv": "level2median",
    "longitude.csv": "longitude",
    "longitudinalWaterSpeed.csv": "longitudinalWaterSpeed",
    "portPitch.csv": "portPitch",
    "portRudder.csv": "portRudder",
    "speedKmh.csv": "speedKmh",
    "speedKnots.csv": "speedKnots",
    "starboardPitch.csv": "starboardPitch",
    "starboardRudder.csv": "starboardRudder",
    "trackDegreeMagnetic.csv": "trackDegreeMagnetic",
    "trackDegreeTrue.csv": "trackDegreeTrue",
    "trueHeading.csv": "trueHeading",
    "windAngle.csv": "windAngle",
    "windSpeed.csv": "windSpeed",
}

MODEL_NAMES = {
    "linear_regression": "Linear Regression",
    "ridge_regression": "Ridge Regression",
    "lasso_regression": "Lasso Regression",
    "elastic_net": "Elastic Net Regression",
    "bayesian_ridge": "Bayesian Ridge Regression",
    "huber_regression": "Huber Regressor",
    "decision_tree": "Decision Tree Regressor",
    "random_forest": "Random Forest Regressor",
    "extra_trees": "Extra Trees Regressor",
    "gradient_boosting": "Gradient Boosting Regressor",
    "hist_gradient_boosting": "Histogram Gradient Boosting Regressor",
    "ada_boost": "AdaBoost Regressor",
    "k_neighbors": "K-Neighbors Regressor",
    "svr": "Support Vector Regressor",
}

DEFAULT_RUN_CONFIG = {
    "testSize": 0.2,
    "randomState": 42,
    "windowMinutes": 60,
    "predictionSampleSize": 30,
    "shuffleSplit": True,
}

DATAFRAME_ROOT_DIRNAME = "dataframes"


def to_float(value: Any, digits: int = 6) -> float:
    return float(np.round(float(value), digits))


def ticks_to_datetime(ticks_series: pd.Series) -> pd.Series:
    unix_us = (ticks_series.astype("int64") - DOTNET_TICKS_AT_UNIX_EPOCH) // 10
    return pd.to_datetime(unix_us, unit="us", errors="coerce")


def coord_to_decimal(value: Any) -> float:
    if pd.isna(value):
        return np.nan

    text = str(value).strip()
    if len(text) < 2:
        return np.nan

    direction = text[-1].upper()
    numeric = text[:-1]

    try:
        dm = float(numeric)
    except ValueError:
        return np.nan

    degrees = int(dm // 100)
    minutes = dm - degrees * 100
    decimal = degrees + minutes / 60.0

    if direction in {"S", "W"}:
        decimal = -decimal

    return decimal


def load_sensor_series(
    dataset_dir: Path, csv_name: str, feature_name: str, window_label: str
) -> pd.Series:
    path = dataset_dir / csv_name
    if not path.exists():
        raise FileNotFoundError(f"Missing dataset file: {csv_name}")

    frame = pd.read_csv(path, header=None, names=["ticks", feature_name])
    frame["timestamp"] = ticks_to_datetime(frame["ticks"])

    if feature_name in {"latitude", "longitude"}:
        frame[feature_name] = frame[feature_name].apply(coord_to_decimal)
    else:
        frame[feature_name] = pd.to_numeric(frame[feature_name], errors="coerce")

    series = (
        frame[["timestamp", feature_name]]
        .dropna()
        .set_index("timestamp")[feature_name]
        .resample(window_label)
        .mean()
    )
    return series.rename(feature_name)


def compute_dataset_signature(dataset_dir: Path) -> str:
    digest = hashlib.sha1()
    for csv_name in sorted(FILE_MAP.keys()):
        path = dataset_dir / csv_name
        file_stat = path.stat()
        digest.update(csv_name.encode("utf-8"))
        digest.update(str(file_stat.st_size).encode("utf-8"))
        digest.update(str(file_stat.st_mtime_ns).encode("utf-8"))

    return digest.hexdigest()[:16]


def slugify(value: str) -> str:
    text = value.strip().lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    text = text.strip("-")
    return text or "dataset"


def resolve_cache_root() -> Path:
    configured = os.environ.get("MODEL_DATAFRAME_DIR", "").strip()
    if not configured:
        # Backward-compatible env var.
        configured = os.environ.get("MODEL_DATAFRAME_CACHE_DIR", "").strip()
    if configured:
        configured_path = Path(configured)
        if not configured_path.is_absolute():
            configured_path = (Path.cwd() / configured_path).resolve()
        return configured_path

    candidates = [
        (Path.cwd() / DATAFRAME_ROOT_DIRNAME).resolve(),
        (Path(__file__).resolve().parent / DATAFRAME_ROOT_DIRNAME).resolve(),
        (Path(__file__).resolve().parent.parent / DATAFRAME_ROOT_DIRNAME).resolve(),
    ]
    for candidate in candidates:
        if candidate.exists() and candidate.is_dir():
            return candidate

    return candidates[0]


def build_dataset_cache_key(dataset_dir: Path, dataset_id: str | None = None) -> str:
    if dataset_id and dataset_id.strip():
        return slugify(dataset_id)
    resolved = dataset_dir.resolve()
    return slugify(resolved.name)


def build_cache_dataset_dir(dataset_dir: Path, dataset_key: str) -> Path:
    cache_root = resolve_cache_root()
    return cache_root / dataset_key


def build_cache_file_path(
    dataset_dir: Path, dataset_key: str, window_label: str
) -> Path:
    signature = compute_dataset_signature(dataset_dir)
    cache_dir = build_cache_dataset_dir(dataset_dir, dataset_key)
    file_name = f"{dataset_key}__{window_label}__{signature}.pkl"
    return cache_dir / file_name


def load_preprocessed_cache(cache_file: Path) -> Dict[str, Any] | None:
    if not cache_file.exists():
        return None

    try:
        payload = pd.read_pickle(cache_file)
    except Exception:
        return None

    if not isinstance(payload, dict):
        return None

    required = {
        "cleaned",
        "rows_after_merge",
        "cols_after_merge",
        "rows_after_features",
        "cols_after_features",
    }
    if not required.issubset(payload.keys()):
        return None

    if not isinstance(payload["cleaned"], pd.DataFrame):
        return None

    return payload


def save_preprocessed_cache(cache_file: Path, payload: Dict[str, Any]) -> None:
    cache_file.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = cache_file.with_suffix(f"{cache_file.suffix}.tmp")
    pd.to_pickle(payload, tmp_path)
    tmp_path.replace(cache_file)


def has_complete_raw_dataset(dataset_dir: Path) -> bool:
    if not dataset_dir.exists() or not dataset_dir.is_dir():
        return False
    return all((dataset_dir / csv_name).exists() for csv_name in FILE_MAP.keys())


def sorted_cache_files(cache_dir: Path, dataset_key: str, window_label: str) -> List[Path]:
    if not cache_dir.exists() or not cache_dir.is_dir():
        return []
    candidates: List[Path] = []
    patterns = [
        f"{dataset_key}__{window_label}__*.pkl",
        # Legacy naming styles.
        f"prepared_{window_label}_*.pkl",
    ]
    seen: set[Path] = set()
    for pattern in patterns:
        for file_path in cache_dir.glob(pattern):
            if file_path not in seen and file_path.is_file():
                candidates.append(file_path)
                seen.add(file_path)

    return sorted(candidates, key=lambda item: item.stat().st_mtime_ns, reverse=True)


def list_candidate_cache_dirs(dataset_dir: Path, dataset_key: str) -> List[Path]:
    root = resolve_cache_root()
    legacy_root = (Path(__file__).resolve().parent.parent / "prepared_dataframes").resolve()

    candidates: List[Path] = [
        build_cache_dataset_dir(dataset_dir, dataset_key),
        dataset_dir / ".cache",
    ]

    for candidate_root in [root, legacy_root]:
        if candidate_root.exists() and candidate_root.is_dir():
            for matched in candidate_root.glob(f"{dataset_key}-*"):
                if matched.is_dir():
                    candidates.append(matched)

    deduped: List[Path] = []
    seen: set[Path] = set()
    for path in candidates:
        resolved = path.resolve()
        if resolved not in seen:
            deduped.append(path)
            seen.add(resolved)

    return deduped


def load_latest_cache_for_window(
    dataset_dir: Path, dataset_key: str, window_label: str
) -> Dict[str, Any] | None:
    for directory in list_candidate_cache_dirs(dataset_dir, dataset_key):
        for cache_file in sorted_cache_files(directory, dataset_key, window_label):
            payload = load_preprocessed_cache(cache_file)
            if payload:
                return payload

    return None


def build_dataset(
    dataset_dir: Path, run_config: Dict[str, Any], dataset_key: str
) -> Dict[str, Any]:
    window_minutes = int(run_config["windowMinutes"])
    test_size = float(run_config["testSize"])
    random_state = int(run_config["randomState"])
    shuffle_split = bool(run_config["shuffleSplit"])
    window_label = f"{window_minutes}min"
    raw_dataset_available = has_complete_raw_dataset(dataset_dir)
    cached: Dict[str, Any] | None = None

    if raw_dataset_available:
        cache_file = build_cache_file_path(dataset_dir, dataset_key, window_label)
        cached = load_preprocessed_cache(cache_file)
    else:
        cache_file = None
        cached = load_latest_cache_for_window(dataset_dir, dataset_key, window_label)

    if cached:
        cleaned = cached["cleaned"]
        rows_after_merge = int(cached["rows_after_merge"])
        cols_after_merge = int(cached["cols_after_merge"])
        rows_after_features = int(cached["rows_after_features"])
        cols_after_features = int(cached["cols_after_features"])
    else:
        if not raw_dataset_available:
            raise FileNotFoundError(
                "Raw dataset files are missing and no prepared dataframe cache was found. "
                f"Expected cache under '{build_cache_dataset_dir(dataset_dir, dataset_key)}' for key '{dataset_key}'. "
                "Run at least once with full raw CSV files to create prepared cache."
            )

        sensor_series = []
        for csv_name, feature_name in FILE_MAP.items():
            sensor_series.append(
                load_sensor_series(dataset_dir, csv_name, feature_name, window_label)
            )

        merged = pd.concat(sensor_series, axis=1, join="inner").dropna()
        rows_after_merge, cols_after_merge = merged.shape

        interval_seconds = int(pd.Timedelta(window_label).total_seconds())
        merged["energy_tons_interval"] = (
            merged["fuelDensity"]
            * merged["fuelVolumeFlowRate"]
            * interval_seconds
            / 1000.0
        )

        merged["rudder_mean"] = (merged["portRudder"] + merged["starboardRudder"]) / 2.0
        merged["pitch_mean"] = (merged["portPitch"] + merged["starboardPitch"]) / 2.0
        merged["level_difference"] = (
            merged["level1median"] - merged["level2median"]
        ).abs()
        merged["speed_ratio_stw_sog"] = merged["longitudinalWaterSpeed"] / merged[
            "speedKnots"
        ].replace(0, np.nan)
        merged["wind_effect"] = merged["windSpeed"] * np.cos(
            np.radians(merged["windAngle"])
        )

        cleaned = merged.replace([np.inf, -np.inf], np.nan).dropna()
        rows_after_features, cols_after_features = cleaned.shape

        save_preprocessed_cache(
            cache_file,
            {
                "cleaned": cleaned,
                "rows_after_merge": int(rows_after_merge),
                "cols_after_merge": int(cols_after_merge),
                "rows_after_features": int(rows_after_features),
                "cols_after_features": int(cols_after_features),
            },
        )

    feature_frame = cleaned.drop(
        columns=["energy_tons_interval", "fuelDensity", "fuelVolumeFlowRate"]
    )
    target = cleaned["energy_tons_interval"]

    x_train, x_test, y_train, y_test = train_test_split(
        feature_frame,
        target,
        test_size=test_size,
        random_state=random_state if shuffle_split else None,
        shuffle=shuffle_split,
    )

    return {
        "x_train": x_train,
        "x_test": x_test,
        "y_train": y_train,
        "y_test": y_test,
        "feature_names": feature_frame.columns.tolist(),
        "rows_after_merge": rows_after_merge,
        "cols_after_merge": cols_after_merge,
        "rows_after_features": rows_after_features,
        "cols_after_features": cols_after_features,
        "interval_label": window_label,
        "target_mean": float(target.mean()),
        "target_std": float(target.std()),
        "target_min": float(target.min()),
        "target_max": float(target.max()),
    }


def get_bool(params: Dict[str, Any], key: str, default: bool) -> bool:
    value = params.get(key, default)
    return bool(value) if isinstance(value, bool) else default


def get_int(params: Dict[str, Any], key: str, default: int) -> int:
    value = params.get(key, default)
    return int(value) if isinstance(value, (int, float)) else default


def get_float(params: Dict[str, Any], key: str, default: float) -> float:
    value = params.get(key, default)
    return float(value) if isinstance(value, (int, float)) else default


def create_model(model_id: str, params: Dict[str, Any], random_state: int):
    if model_id == "linear_regression":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            StandardScaler(),
            LinearRegression(fit_intercept=get_bool(params, "fit_intercept", True)),
        )

    if model_id == "ridge_regression":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            StandardScaler(),
            Ridge(alpha=get_float(params, "alpha", 1.0), random_state=random_state),
        )

    if model_id == "lasso_regression":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            StandardScaler(),
            Lasso(
                alpha=get_float(params, "alpha", 0.01),
                max_iter=get_int(params, "max_iter", 5000),
                random_state=random_state,
            ),
        )

    if model_id == "elastic_net":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            StandardScaler(),
            ElasticNet(
                alpha=get_float(params, "alpha", 0.01),
                l1_ratio=get_float(params, "l1_ratio", 0.5),
                max_iter=get_int(params, "max_iter", 5000),
                random_state=random_state,
            ),
        )

    if model_id == "bayesian_ridge":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            StandardScaler(),
            BayesianRidge(
                fit_intercept=get_bool(params, "fit_intercept", True),
                alpha_1=get_float(params, "alpha_1", 0.000001),
                alpha_2=get_float(params, "alpha_2", 0.000001),
                lambda_1=get_float(params, "lambda_1", 0.000001),
                lambda_2=get_float(params, "lambda_2", 0.000001),
            ),
        )

    if model_id == "huber_regression":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            StandardScaler(),
            HuberRegressor(
                epsilon=get_float(params, "epsilon", 1.35),
                alpha=get_float(params, "alpha", 0.0001),
                max_iter=get_int(params, "max_iter", 200),
            ),
        )

    if model_id == "decision_tree":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            DecisionTreeRegressor(
                max_depth=get_int(params, "max_depth", 12),
                min_samples_split=get_int(params, "min_samples_split", 2),
                min_samples_leaf=get_int(params, "min_samples_leaf", 1),
                random_state=random_state,
            ),
        )

    if model_id == "random_forest":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            RandomForestRegressor(
                n_estimators=get_int(params, "n_estimators", 200),
                max_depth=get_int(params, "max_depth", 14),
                min_samples_split=get_int(params, "min_samples_split", 2),
                min_samples_leaf=get_int(params, "min_samples_leaf", 1),
                random_state=random_state,
                n_jobs=-1,
            ),
        )

    if model_id == "extra_trees":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            ExtraTreesRegressor(
                n_estimators=get_int(params, "n_estimators", 300),
                max_depth=get_int(params, "max_depth", 18),
                min_samples_split=get_int(params, "min_samples_split", 2),
                min_samples_leaf=get_int(params, "min_samples_leaf", 1),
                random_state=random_state,
                n_jobs=-1,
            ),
        )

    if model_id == "gradient_boosting":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            GradientBoostingRegressor(
                n_estimators=get_int(params, "n_estimators", 300),
                learning_rate=get_float(params, "learning_rate", 0.05),
                max_depth=get_int(params, "max_depth", 3),
                random_state=random_state,
            ),
        )

    if model_id == "hist_gradient_boosting":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            HistGradientBoostingRegressor(
                max_iter=get_int(params, "max_iter", 300),
                learning_rate=get_float(params, "learning_rate", 0.05),
                max_depth=get_int(params, "max_depth", 8),
                l2_regularization=get_float(params, "l2_regularization", 0.0),
                random_state=random_state,
            ),
        )

    if model_id == "ada_boost":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            AdaBoostRegressor(
                n_estimators=get_int(params, "n_estimators", 300),
                learning_rate=get_float(params, "learning_rate", 0.05),
                random_state=random_state,
            ),
        )

    if model_id == "k_neighbors":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            StandardScaler(),
            KNeighborsRegressor(
                n_neighbors=get_int(params, "n_neighbors", 8),
                p=get_int(params, "p", 2),
                weights=(
                    "distance"
                    if get_bool(params, "distance_weights", True)
                    else "uniform"
                ),
            ),
        )

    if model_id == "svr":
        return make_pipeline(
            SimpleImputer(strategy="median"),
            StandardScaler(),
            SVR(
                C=get_float(params, "c", 10.0),
                epsilon=get_float(params, "epsilon", 0.1),
                gamma=get_float(params, "gamma", 0.1),
                kernel="rbf",
            ),
        )

    raise ValueError(f"Unsupported model id: {model_id}")


def extract_feature_importance(
    model: Any, feature_names: List[str]
) -> List[Dict[str, float]]:
    estimator = model.named_steps[list(model.named_steps.keys())[-1]]

    values: np.ndarray
    if hasattr(estimator, "feature_importances_"):
        values = np.asarray(estimator.feature_importances_).reshape(-1)
    elif hasattr(estimator, "coef_"):
        values = np.abs(np.asarray(estimator.coef_).reshape(-1))
    else:
        return []

    pairs = []
    for index, feature in enumerate(feature_names):
        score = values[index] if index < values.shape[0] else 0.0
        pairs.append({"feature": feature, "score": to_float(score, digits=8)})

    pairs.sort(key=lambda item: item["score"], reverse=True)
    return pairs


def build_learning_curve(
    model_id: str,
    params: Dict[str, Any],
    random_state: int,
    x_train: pd.DataFrame,
    y_train: pd.Series,
    x_test: pd.DataFrame,
    y_test: pd.Series,
) -> Dict[str, List[float]]:
    total_rows = len(x_train)
    if total_rows < 2:
        return {
            "trainSizesPercent": [100.0],
            "trainRmse": [0.0],
            "testRmse": [0.0],
        }

    raw_sizes = np.linspace(0.1, 1.0, 8)
    sample_sizes: List[int] = []
    seen = set()
    for frac in raw_sizes:
        size = max(2, int(total_rows * frac))
        size = min(size, total_rows)
        if size not in seen:
            sample_sizes.append(size)
            seen.add(size)

    if sample_sizes[-1] != total_rows:
        sample_sizes.append(total_rows)

    train_sizes_percent: List[float] = []
    train_rmse_curve: List[float] = []
    test_rmse_curve: List[float] = []

    for size in sample_sizes:
        model = create_model(model_id, params, random_state)

        x_sub = x_train.iloc[:size]
        y_sub = y_train.iloc[:size]

        model.fit(x_sub, y_sub)
        train_pred = model.predict(x_sub)
        test_pred = model.predict(x_test)

        train_rmse = np.sqrt(mean_squared_error(y_sub, train_pred))
        test_rmse = np.sqrt(mean_squared_error(y_test, test_pred))

        train_sizes_percent.append(to_float((size / total_rows) * 100.0, 2))
        train_rmse_curve.append(to_float(train_rmse))
        test_rmse_curve.append(to_float(test_rmse))

    return {
        "trainSizesPercent": train_sizes_percent,
        "trainRmse": train_rmse_curve,
        "testRmse": test_rmse_curve,
    }


def evaluate_model(
    model_id: str,
    params: Dict[str, Any],
    dataset_dir: Path,
    run_config: Dict[str, Any],
    dataset_id: str | None = None,
) -> Dict[str, Any]:
    dataset_key = build_dataset_cache_key(dataset_dir, dataset_id)
    data = build_dataset(dataset_dir, run_config, dataset_key)
    model = create_model(model_id, params, int(run_config["randomState"]))

    x_train = data["x_train"]
    x_test = data["x_test"]
    y_train = data["y_train"]
    y_test = data["y_test"]

    fit_start = time.perf_counter()
    model.fit(x_train, y_train)
    train_pred = model.predict(x_train)
    test_pred = model.predict(x_test)
    training_seconds = time.perf_counter() - fit_start

    train_rmse = np.sqrt(mean_squared_error(y_train, train_pred))
    test_rmse = np.sqrt(mean_squared_error(y_test, test_pred))
    train_mae = mean_absolute_error(y_train, train_pred)
    test_mae = mean_absolute_error(y_test, test_pred)
    train_r2 = r2_score(y_train, train_pred)
    test_r2 = r2_score(y_test, test_pred)

    residuals = np.asarray(test_pred) - np.asarray(y_test)
    prediction_rows = []
    sample_count = min(int(run_config["predictionSampleSize"]), len(y_test))
    for idx in range(sample_count):
        actual = float(y_test.iloc[idx])
        predicted = float(test_pred[idx])
        prediction_rows.append(
            {
                "actual": to_float(actual),
                "predicted": to_float(predicted),
                "residual": to_float(predicted - actual),
            }
        )

    feature_importance = extract_feature_importance(model, data["feature_names"])
    learning_curve = build_learning_curve(
        model_id,
        params,
        int(run_config["randomState"]),
        x_train,
        y_train,
        x_test,
        y_test,
    )

    train_ratio = 1.0 - float(run_config["testSize"])
    test_ratio = float(run_config["testSize"])

    return {
        "runConfig": run_config,
        "dataset": {
            "rowsAfterMerge": int(data["rows_after_merge"]),
            "columnsAfterMerge": int(data["cols_after_merge"]),
            "rowsAfterFeatures": int(data["rows_after_features"]),
            "columnsAfterFeatures": int(data["cols_after_features"]),
            "trainRows": int(len(x_train)),
            "testRows": int(len(x_test)),
            "featureCount": int(len(data["feature_names"])),
            "interval": data["interval_label"],
            "targetName": "energy_tons_interval",
            "trainRatio": to_float(train_ratio, 3),
            "testRatio": to_float(test_ratio, 3),
            "targetMean": to_float(data["target_mean"]),
            "targetStd": to_float(data["target_std"]),
            "targetMin": to_float(data["target_min"]),
            "targetMax": to_float(data["target_max"]),
        },
        "model": {
            "id": model_id,
            "displayName": MODEL_NAMES[model_id],
            "parameters": params,
            "trainingSeconds": to_float(training_seconds),
        },
        "metrics": {
            "trainRmse": to_float(train_rmse),
            "testRmse": to_float(test_rmse),
            "trainMae": to_float(train_mae),
            "testMae": to_float(test_mae),
            "trainR2": to_float(train_r2),
            "testR2": to_float(test_r2),
            "generalizationGapR2": to_float(train_r2 - test_r2),
        },
        "residuals": {
            "mean": to_float(np.mean(residuals)),
            "std": to_float(np.std(residuals)),
            "maxAbs": to_float(np.max(np.abs(residuals))),
        },
        "learningCurve": learning_curve,
        "featureImportance": feature_importance[:30],
        "predictions": prediction_rows,
    }


def parse_object_payload(text: str, field_name: str) -> Dict[str, Any]:
    if not text.strip():
        return {}
    parsed = json.loads(text)
    if isinstance(parsed, dict):
        return parsed
    raise ValueError(f"{field_name} payload must be an object.")


def sanitize_run_config(config: Dict[str, Any]) -> Dict[str, Any]:
    merged = {**DEFAULT_RUN_CONFIG, **config}

    test_size_raw = merged.get("testSize", DEFAULT_RUN_CONFIG["testSize"])
    random_state_raw = merged.get("randomState", DEFAULT_RUN_CONFIG["randomState"])
    window_raw = merged.get("windowMinutes", DEFAULT_RUN_CONFIG["windowMinutes"])
    sample_raw = merged.get(
        "predictionSampleSize", DEFAULT_RUN_CONFIG["predictionSampleSize"]
    )
    shuffle_raw = merged.get("shuffleSplit", DEFAULT_RUN_CONFIG["shuffleSplit"])

    test_size = float(test_size_raw)
    test_size = min(max(test_size, 0.05), 0.45)
    random_state = int(random_state_raw)
    random_state = min(max(random_state, 0), 999_999)
    window_minutes = int(window_raw)
    window_minutes = min(max(window_minutes, 15), 240)
    prediction_sample_size = int(sample_raw)
    prediction_sample_size = min(max(prediction_sample_size, 5), 150)

    if isinstance(shuffle_raw, bool):
        shuffle_split = shuffle_raw
    elif isinstance(shuffle_raw, str):
        shuffle_split = shuffle_raw.lower() == "true"
    else:
        shuffle_split = bool(shuffle_raw)

    return {
        "testSize": to_float(test_size, 3),
        "randomState": random_state,
        "windowMinutes": window_minutes,
        "predictionSampleSize": prediction_sample_size,
        "shuffleSplit": shuffle_split,
    }


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run selected ship energy model.")
    parser.add_argument("--model", required=True, choices=list(MODEL_NAMES.keys()))
    parser.add_argument("--params", default="{}")
    parser.add_argument("--config", default="{}")
    parser.add_argument("--dataset-dir", required=True)
    parser.add_argument("--dataset-id", default="")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    dataset_dir = Path(args.dataset_dir)

    params = parse_object_payload(args.params, "Params")
    run_config = sanitize_run_config(parse_object_payload(args.config, "Config"))
    dataset_id = args.dataset_id.strip() or None

    result = evaluate_model(
        args.model, params, dataset_dir, run_config, dataset_id=dataset_id
    )
    sys.stdout.write(json.dumps(result))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        sys.stderr.write(str(error))
        raise SystemExit(1)
