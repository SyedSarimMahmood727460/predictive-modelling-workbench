# Predictive Modeling Workbench

Next.js frontend + Python model backend with reusable prepared dataframes.

## Architecture

- Frontend calls `POST /api/model/run`.
- If `MODEL_API_URL` is set, frontend proxies to deployed Python backend.
- If `MODEL_API_URL` is not set, frontend runs local Python via `spawn`.

## Local Run

1. Install Node deps:

```bash
npm install
```

2. Install Python deps:

```bash
python -m pip install -r requirements.txt
```

3. Optional env values:

```powershell
$env:PYTHON_BIN = (Get-Command python).Source
$env:MODEL_DATASET_DIR = "rawdata"
$env:MODEL_DATASET_ID = "ms-smyril-2010"
$env:MODEL_DATAFRAME_DIR = "dataframes"
```

4. Start app:

```bash
npm run dev
```

## Vercel Deploy (Recommended)

Deploy as two Vercel projects from the same repo.

### 1) Backend Project (Python)

- Create Vercel project with **Root Directory**: `backend`
- `backend/vercel.json` is already configured for `@vercel/python`
- Set environment variables in backend project:
  - `MODEL_DATASET_ID=ms-smyril-2010`
  - `MODEL_DATAFRAME_DIR=dataframes`
- Ensure prepared dataframes are present under:
  - `backend/dataframes/ms-smyril-2010/`
- Deploy and verify:
  - `https://<backend-domain>/health`
  - `https://<backend-domain>/models`

### 2) Frontend Project (Next.js)

- Create second Vercel project with **Root Directory**: `.`
- Set environment variable:
  - `MODEL_API_URL=https://<backend-domain>`
- Deploy frontend.

## Dataframe Storage

- Dataframes are stored by dataset id:
  - `dataframes/<dataset-id>/`
- File format:
  - `<dataset-id>__<window>__<signature>.pkl`
- Changing window (for example `60min` -> `30min`) creates a separate dataframe file.
