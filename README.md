# Ship Energy Studio

Local Next.js + Python ML workbench for ship energy prediction.

## Architecture

- Frontend calls `POST /api/model/run`.
- Next.js API route runs local Python script `backend/model_service.py` via `spawn`.
- The backend executes only the selected model.

## Local Setup

1. Install frontend dependencies.

```bash
npm install
```

2. Install Python dependencies.

```bash
python -m pip install -r requirements.txt
```

3. (Optional) If needed, set the exact Python path.

```powershell
$env:PYTHON_BIN = (Get-Command python).Source
```

4. (Optional) Set dataset and dataframe cache locations.

```powershell
$env:MODEL_DATASET_DIR = "rawdata"
$env:MODEL_DATASET_ID = "ms-smyril-2010"
$env:MODEL_DATAFRAME_DIR = "dataframes"
```

5. Start app.

```bash
npm run dev
```

6. Open `http://localhost:3000`.

## Dataset Cache

- Preprocessed merged dataframe cache is created automatically at:
  - `dataframes/<dataset-id>/`
- File naming:
  - `<dataset-id>__<window>__<signature>.pkl`
- Cache is keyed by:
  - dataset id (`<dataset-id>`, for example `ms-smyril-2010`)
  - dataset file signature (size + modification time)
  - window size (`windowMinutes`)
- If cache exists, it is reused; if not, it is created automatically.
- Changing window size (for example `60min` to `30min`) creates a new dataframe file.
- Cache-only mode is supported:
  - if raw CSVs are missing, the app uses the latest prepared dataframe for that dataset/window
  - first successful run with raw CSVs is still required to create the cache

## Notes

- Raw dataset source remains in `rawdata/`.
- Cache files are ignored via `.gitignore`.
