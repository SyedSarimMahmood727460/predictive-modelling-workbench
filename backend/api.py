import os
from pathlib import Path
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

try:
    from .model_service import MODEL_NAMES, evaluate_model, sanitize_run_config
except ImportError:  # pragma: no cover - supports direct module execution
    from model_service import MODEL_NAMES, evaluate_model, sanitize_run_config


def resolve_dataset_dir() -> Path:
    env_dir = os.environ.get("MODEL_DATASET_DIR", "").strip()
    if env_dir:
        candidate = Path(env_dir)
        if not candidate.is_absolute():
            candidate = (Path.cwd() / candidate).resolve()
        if candidate.exists():
            return candidate

    configured = (Path.cwd() / "rawdata").resolve()
    if configured.exists():
        return configured

    local = (Path(__file__).resolve().parent.parent / "rawdata").resolve()
    if local.exists():
        return local

    return configured


DATASET_DIR = resolve_dataset_dir()
app = FastAPI(title="Ship Energy Model API", version="1.0.0")


class RunRequest(BaseModel):
    modelId: str = Field(min_length=1)
    params: Dict[str, Any] = Field(default_factory=dict)
    runConfig: Dict[str, Any] = Field(default_factory=dict)
    datasetId: str = ""


@app.get("/health")
def health() -> Dict[str, Any]:
    dataframe_dir = os.environ.get("MODEL_DATAFRAME_DIR", "dataframes")
    dataset_id = os.environ.get("MODEL_DATASET_ID", "")
    return {
        "status": "ok",
        "datasetDir": str(DATASET_DIR),
        "dataframeDir": dataframe_dir,
        "datasetId": dataset_id,
    }


@app.get("/models")
def models() -> Dict[str, Any]:
    return {"models": sorted(MODEL_NAMES.keys()), "count": len(MODEL_NAMES)}


@app.post("/run")
def run_model(request: RunRequest) -> Dict[str, Any]:
    if request.modelId not in MODEL_NAMES:
        raise HTTPException(
            status_code=400, detail=f"Unsupported model '{request.modelId}'."
        )

    try:
        run_config = sanitize_run_config(request.runConfig)
        dataset_id = request.datasetId.strip() or os.environ.get(
            "MODEL_DATASET_ID", ""
        ).strip()
        result = evaluate_model(
            request.modelId,
            request.params,
            DATASET_DIR,
            run_config,
            dataset_id or None,
        )
        return {"result": result}
    except HTTPException:
        raise
    except Exception as error:  # pragma: no cover - safety boundary
        raise HTTPException(status_code=500, detail=str(error)) from error
