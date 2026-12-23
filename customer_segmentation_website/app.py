import os
from functools import wraps

import numpy as np
import pandas as pd
from flask import Flask, jsonify, render_template, request, session
from werkzeug.security import check_password_hash

from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "change-this-secret-key-before-deployment")
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10 MB

FEATURES = ["Age", "Annual Income (k$)", "Spending Score (1-100)"]
REQUIRED_ADMIN_USER = os.environ.get("ADMIN_USERNAME", "admin")
# Set ADMIN_PASSWORD_HASH to a Werkzeug password hash before deployment.
ADMIN_PASSWORD_HASH = os.environ.get("ADMIN_PASSWORD_HASH", "")

def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("is_admin"):
            return jsonify({"error": "Please sign in as an administrator."}), 401
        return fn(*args, **kwargs)
    return wrapper

@app.get("/")
def home():
    return render_template("index.html")

@app.post("/api/cluster")
def cluster_customers():
    uploaded = request.files.get("file")
    if not uploaded or not uploaded.filename:
        return jsonify({"error": "Please choose a CSV file."}), 400
    if not uploaded.filename.lower().endswith(".csv"):
        return jsonify({"error": "Only CSV files are supported."}), 400

    try:
        data = pd.read_csv(uploaded)
    except Exception:
        return jsonify({"error": "The CSV file could not be read. Please check its format."}), 400

    missing = [column for column in FEATURES if column not in data.columns]
    if missing:
        return jsonify({
            "error": "Missing required columns: " + ", ".join(missing),
            "required_columns": FEATURES
        }), 400

    numeric = data[FEATURES].apply(pd.to_numeric, errors="coerce")
    valid_mask = numeric.notna().all(axis=1)
    numeric = numeric.loc[valid_mask].copy()
    if len(numeric) < 5:
        return jsonify({"error": "At least 5 rows with valid values in all three feature columns are required."}), 400

    if not np.isfinite(numeric.to_numpy()).all():
        return jsonify({"error": "The selected columns contain invalid numeric values."}), 400

    scaler = StandardScaler()
    scaled = scaler.fit_transform(numeric)
    model = KMeans(n_clusters=5, random_state=42, n_init=10)
    labels = model.fit_predict(scaled)

    result = numeric.copy()
    result["Cluster"] = labels
    cluster_summary = []
    for cluster_id in range(5):
        group = result[result["Cluster"] == cluster_id]
        if group.empty:
            continue
        cluster_summary.append({
            "cluster": int(cluster_id),
            "customers": int(len(group)),
            "avg_age": round(float(group["Age"].mean()), 2),
            "avg_income": round(float(group["Annual Income (k$)"].mean()), 2),
            "avg_spending": round(float(group["Spending Score (1-100)"].mean()), 2)
        })

    preview = []
    for row in result.head(100).itertuples(index=False, name=None):
        preview.append({
            "age": round(float(row[0]), 2),
            "income": round(float(row[1]), 2),
            "spending": round(float(row[2]), 2),
            "cluster": int(row[3])
        })

    # Store only summary metadata in the signed session for the admin overview.
    session["last_upload"] = {
        "rows": int(len(result)),
        "columns": list(data.columns),
        "valid_rows": int(len(result)),
        "filename": uploaded.filename[:120]
    }

    return jsonify({
        "filename": uploaded.filename,
        "total_customers": int(len(result)),
        "excluded_rows": int(len(data) - len(result)),
        "cluster_count": 5,
        "average_income": round(float(result["Annual Income (k$)"].mean()), 2),
        "average_spending": round(float(result["Spending Score (1-100)"].mean()), 2),
        "columns": list(data.columns),
        "preview": preview,
        "clusters": cluster_summary
    })

@app.post("/api/admin/login")
def admin_login():
    payload = request.get_json(silent=True) or {}
    username = str(payload.get("username", ""))
    password = str(payload.get("password", ""))
    if not ADMIN_PASSWORD_HASH:
        return jsonify({"error": "Admin login is not configured. Set ADMIN_PASSWORD_HASH in the environment."}), 503
    if username != REQUIRED_ADMIN_USER or not check_password_hash(ADMIN_PASSWORD_HASH, password):
        return jsonify({"error": "Invalid username or password."}), 401
    session["is_admin"] = True
    return jsonify({"message": "Administrator signed in.", "username": REQUIRED_ADMIN_USER})

@app.post("/api/admin/logout")
def admin_logout():
    session.pop("is_admin", None)
    return jsonify({"message": "Signed out."})

@app.get("/api/admin/overview")
@admin_required
def admin_overview():
    return jsonify({
        "institution": "Tamil Nadu Engineering College",
        "last_upload": session.get("last_upload"),
        "message": "Only upload metadata is kept in the session. The CSV itself is processed in memory and is not permanently stored."
    })

@app.get("/health")
def health():
    return jsonify({"status": "ok"})

if __name__ == "__main__":
    # Local development only. Use a production WSGI server for deployment.
    app.run(debug=True)
