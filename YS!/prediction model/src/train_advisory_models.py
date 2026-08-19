"""Train chained XGBoost farm-advisory models on the saved 80/20 split."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier, XGBRegressor
from xgboost.callback import EarlyStopping

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))

from features import TARGETS, feature_columns  # noqa: E402
from paths import (  # noqa: E402
    META_PATH,
    METRICS_DIR,
    MODELS_DIR,
    SPLIT_TEST,
    SPLIT_TRAIN,
)

RANDOM_STATE = 42
VAL_FRACTION_OF_TRAIN = 0.10


def parse_args():
    import argparse

    p = argparse.ArgumentParser(description="Train chained advisory XGBoost models.")
    p.add_argument("--quick", action="store_true", help="Fewer rows and trees for a smoke test.")
    p.add_argument("--n-estimators", type=int, default=350)
    p.add_argument("--max-depth", type=int, default=7)
    p.add_argument("--learning-rate", type=float, default=0.05)
    return p.parse_args()


def regression_metrics(y_true, y_pred) -> dict:
    y_true = np.asarray(y_true, dtype=float)
    y_pred = np.asarray(y_pred, dtype=float)
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    mae = float(mean_absolute_error(y_true, y_pred))
    r2 = float(r2_score(y_true, y_pred))
    denom = np.clip(np.abs(y_true), 1e-6, None)
    mape = float(np.mean(np.abs((y_true - y_pred) / denom)) * 100)
    return {"rmse": round(rmse, 4), "mae": round(mae, 4), "r2": round(r2, 4), "mape_pct": round(mape, 2)}


def classification_metrics(y_true, y_pred) -> dict:
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "f1_macro": round(float(f1_score(y_true, y_pred, average="macro")), 4),
    }


def collect_cat_levels(train: pd.DataFrame, columns: list[str]) -> dict[str, list[str]]:
    levels = {}
    for col in columns:
        if col not in train.columns:
            continue
        if pd.api.types.is_numeric_dtype(train[col]) and not pd.api.types.is_bool_dtype(train[col]):
            continue
        levels[col] = sorted(train[col].astype(str).unique().tolist())
    return levels


def make_xy(
    df: pd.DataFrame,
    features: list[str],
    target: str | None,
    cat_levels: dict[str, list[str]],
) -> tuple[pd.DataFrame, pd.Series | None]:
    X = df.loc[:, features].copy()
    for col in features:
        if col in cat_levels:
            X[col] = pd.Categorical(X[col].astype(str), categories=cat_levels[col])
    y = None if target is None else df[target]
    return X, y


def fit_regressor(X_train, y_train, X_val, y_val, args, n_estimators: int) -> XGBRegressor:
    model = XGBRegressor(
        n_estimators=n_estimators,
        max_depth=args.max_depth,
        learning_rate=args.learning_rate,
        subsample=0.8,
        colsample_bytree=0.8,
        min_child_weight=4,
        reg_lambda=1.0,
        objective="reg:squarederror",
        tree_method="hist",
        enable_categorical=True,
        n_jobs=-1,
        random_state=RANDOM_STATE,
        callbacks=[EarlyStopping(rounds=30, save_best=True)],
    )
    model.fit(X_train, y_train, eval_set=[(X_val, y_val)], verbose=50)
    return model


def fit_classifier(X_train, y_train, X_val, y_val, args, n_estimators: int, n_classes: int) -> XGBClassifier:
    model = XGBClassifier(
        n_estimators=n_estimators,
        max_depth=min(args.max_depth, 6),
        learning_rate=args.learning_rate,
        subsample=0.8,
        colsample_bytree=0.8,
        min_child_weight=2,
        objective="multi:softprob",
        num_class=n_classes,
        eval_metric="mlogloss",
        tree_method="hist",
        enable_categorical=True,
        n_jobs=-1,
        random_state=RANDOM_STATE,
        callbacks=[EarlyStopping(rounds=30, save_best=True)],
    )
    model.fit(X_train, y_train, eval_set=[(X_val, y_val)], verbose=50)
    return model


def by_crop_regression(y_true, y_pred, crop: pd.Series) -> list[dict]:
    rows = []
    y_true = np.asarray(y_true, dtype=float)
    y_pred = np.asarray(y_pred, dtype=float)
    for name in sorted(crop.astype(str).unique()):
        mask = crop.astype(str).to_numpy() == name
        row = {"crop": name, "n": int(mask.sum()), **regression_metrics(y_true[mask], y_pred[mask])}
        rows.append(row)
    return rows


def save_importance(model, features: list[str], path: Path) -> None:
    imp = (
        pd.DataFrame({"feature": features, "importance": model.feature_importances_})
        .sort_values("importance", ascending=False)
        .reset_index(drop=True)
    )
    imp.to_csv(path, index=False)


def main() -> None:
    args = parse_args()
    if not SPLIT_TRAIN.exists() or not SPLIT_TEST.exists():
        raise FileNotFoundError("Run src/build_advisory_dataset.py first.")

    print(f"Loading {SPLIT_TRAIN.name} / {SPLIT_TEST.name} ...")
    train_df = pd.read_csv(SPLIT_TRAIN)
    test_df = pd.read_csv(SPLIT_TEST)

    n_estimators = args.n_estimators
    if args.quick:
        train_df = train_df.sample(n=min(12_000, len(train_df)), random_state=RANDOM_STATE)
        test_df = test_df.sample(n=min(3_000, len(test_df)), random_state=RANDOM_STATE)
        n_estimators = min(n_estimators, 80)
        print(f"Quick mode: train={len(train_df):,} test={len(test_df):,} trees={n_estimators}")

    fit_df, val_df = train_test_split(
        train_df,
        test_size=VAL_FRACTION_OF_TRAIN,
        random_state=RANDOM_STATE,
        stratify=train_df["Crop"],
    )
    print(f"Fit={len(fit_df):,}  early-stop val={len(val_df):,}  test={len(test_df):,}")

    stages = {
        "m1_suitability": TARGETS["suitability_score"],
        "m2_fertilizer": TARGETS["fertilizer_name"],
        "m3_n": TARGETS["n_dose"],
        "m3_p": TARGETS["p_dose"],
        "m3_k": TARGETS["k_dose"],
        "m4_budget": TARGETS["budget"],
        "m5_yield": TARGETS["yield"],
    }
    stage_to_feature_key = {
        "m1_suitability": "m1_suitability",
        "m2_fertilizer": "m2_fertilizer",
        "m3_n": "m3_npk",
        "m3_p": "m3_npk",
        "m3_k": "m3_npk",
        "m4_budget": "m4_budget",
        "m5_yield": "m5_yield",
    }

    all_cols = list(train_df.columns)
    feature_map = {}
    cat_levels = {}
    for key in ["m1_suitability", "m2_fertilizer", "m3_npk", "m4_budget", "m5_yield"]:
        feats = feature_columns(all_cols, key)
        feature_map[key] = feats
        cat_levels[key] = collect_cat_levels(train_df, feats)
        print(f"  {key}: {len(feats)} features, {len(cat_levels[key])} categorical")

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    METRICS_DIR.mkdir(parents=True, exist_ok=True)

    fert_encoder = LabelEncoder()
    fert_encoder.fit(train_df[TARGETS["fertilizer_name"]].astype(str))

    models = {}
    teacher_metrics = {}

    for name, target in stages.items():
        feat_key = stage_to_feature_key[name]
        feats = feature_map[feat_key]
        levels = cat_levels[feat_key]
        print(f"\n=== Training {name} -> {target} ===")
        X_fit, y_fit = make_xy(fit_df, feats, target, levels)
        X_val, y_val = make_xy(val_df, feats, target, levels)
        X_test, y_test = make_xy(test_df, feats, target, levels)

        if name == "m2_fertilizer":
            y_fit_enc = fert_encoder.transform(y_fit.astype(str))
            y_val_enc = fert_encoder.transform(y_val.astype(str))
            model = fit_classifier(
                X_fit,
                y_fit_enc,
                X_val,
                y_val_enc,
                args,
                n_estimators,
                n_classes=len(fert_encoder.classes_),
            )
            pred = fert_encoder.inverse_transform(model.predict(X_test))
            teacher_metrics[name] = classification_metrics(y_test.astype(str), pred)
        else:
            model = fit_regressor(X_fit, y_fit.astype(float), X_val, y_val.astype(float), args, n_estimators)
            pred = model.predict(X_test)
            teacher_metrics[name] = regression_metrics(y_test, pred)
            if name in {"m5_yield", "m4_budget", "m1_suitability"}:
                teacher_metrics[f"{name}_by_crop"] = by_crop_regression(y_test, pred, test_df["Crop"])

        best_iter = int(getattr(model, "best_iteration", 0) or 0)
        teacher_metrics[name]["best_iteration"] = best_iter
        print(name, teacher_metrics[name])
        out_path = MODELS_DIR / f"{name}.json"
        model.save_model(out_path)
        save_importance(model, feats, METRICS_DIR / f"{name}_feature_importance.csv")
        models[name] = model

    print("\n=== Chained evaluation on test (predicted fertilizer feeds later models) ===")
    chained = {}
    X_m2, _ = make_xy(test_df, feature_map["m2_fertilizer"], None, cat_levels["m2_fertilizer"])
    fert_pred = fert_encoder.inverse_transform(models["m2_fertilizer"].predict(X_m2))
    chained["m2_fertilizer"] = classification_metrics(test_df[TARGETS["fertilizer_name"]].astype(str), fert_pred)

    pipe = test_df.copy()
    pipe["Fertilizer_Name"] = fert_pred

    for dose_name, col in (
        ("m3_n", TARGETS["n_dose"]),
        ("m3_p", TARGETS["p_dose"]),
        ("m3_k", TARGETS["k_dose"]),
    ):
        X_d, y_d = make_xy(pipe, feature_map["m3_npk"], col, cat_levels["m3_npk"])
        pred = models[dose_name].predict(X_d)
        pipe[col] = pred
        chained[dose_name] = regression_metrics(y_d, pred)

    X_b, y_b = make_xy(pipe, feature_map["m4_budget"], TARGETS["budget"], cat_levels["m4_budget"])
    budget_pred = models["m4_budget"].predict(X_b)
    chained["m4_budget"] = regression_metrics(y_b, budget_pred)
    chained["m4_budget_by_crop"] = by_crop_regression(y_b, budget_pred, test_df["Crop"])

    X_y, y_y = make_xy(pipe, feature_map["m5_yield"], TARGETS["yield"], cat_levels["m5_yield"])
    yield_pred = models["m5_yield"].predict(X_y)
    chained["m5_yield"] = regression_metrics(y_y, yield_pred)
    chained["m5_yield_by_crop"] = by_crop_regression(y_y, yield_pred, test_df["Crop"])

    profit_true = test_df["CultivationBudget_Net_Profit_INR_per_Acre"].to_numpy(dtype=float)
    profit_pred = (
        yield_pred * test_df["CultivationBudget_Market_Price_INR_per_Quintal"].to_numpy(dtype=float)
        - budget_pred
    )
    chained["profit_formula"] = regression_metrics(profit_true, profit_pred)

    print(json.dumps({k: v for k, v in chained.items() if not k.endswith("_by_crop")}, indent=2))

    meta = {
        "feature_map": feature_map,
        "cat_levels": cat_levels,
        "targets": TARGETS,
        "fertilizer_classes": fert_encoder.classes_.tolist(),
        "quick": bool(args.quick),
        "n_estimators": n_estimators,
    }
    joblib.dump({"meta": meta, "fertilizer_encoder": fert_encoder}, META_PATH)

    report = {
        "teacher_forcing_test": teacher_metrics,
        "chained_test": chained,
        "n_fit": int(len(fit_df)),
        "n_val": int(len(val_df)),
        "n_test": int(len(test_df)),
    }
    (METRICS_DIR / "advisory_metrics.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved models -> {MODELS_DIR}")
    print(f"Saved metrics -> {METRICS_DIR / 'advisory_metrics.json'}")
    print(f"Saved meta    -> {META_PATH}")


if __name__ == "__main__":
    main()
