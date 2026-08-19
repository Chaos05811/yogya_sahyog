"""Project paths. All scripts resolve files from the prediction model/ folder."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

DATA_RAW = ROOT / "data" / "raw" / "merged_crop_soil_training_100k.csv"
DATA_PROCESSED = ROOT / "data" / "processed" / "advisory_full.csv"
SPLIT_TRAIN = ROOT / "data" / "splits" / "train.csv"
SPLIT_TEST = ROOT / "data" / "splits" / "test.csv"
SPLIT_INFO = ROOT / "data" / "splits" / "split_info.json"

LOOKUP_LOCATION = ROOT / "data" / "lookups" / "location_soil_gw.csv"
LOOKUP_CROP = ROOT / "data" / "lookups" / "crop_profile.csv"
LOOKUP_DISTRICT_CROP = ROOT / "data" / "lookups" / "district_crop_history.csv"
WEATHER_API_SCHEMA = ROOT / "data" / "lookups" / "weather_api_schema.json"

MODELS_DIR = ROOT / "models" / "advisory"
META_PATH = MODELS_DIR / "meta.joblib"

METRICS_DIR = ROOT / "outputs" / "metrics"
PREDICTIONS_DIR = ROOT / "outputs" / "predictions"
BEST_CROP_DIR = ROOT / "outputs" / "best_crop"
