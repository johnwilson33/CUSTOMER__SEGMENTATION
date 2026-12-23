# Customer Segmentation System Using K-Means Clustering

A Flask website that accepts a customer CSV, standardizes three numerical features, runs a real five-cluster K-Means model, and displays dashboard charts and tables.

## Required CSV columns

The uploaded CSV must contain these exact column names:

- `Age`
- `Annual Income (k$)`
- `Spending Score (1-100)`

The popular Mall Customers dataset is commonly available from Kaggle. Download its CSV and upload it through the dashboard. This project does not bundle the dataset.

## 1. Install Python

Install Python 3.10 or newer. During installation on Windows, select **Add Python to PATH**.

## 2. Open the project folder

Extract the ZIP file and open the `customer_segmentation_website` folder in VS Code or a terminal.

## 3. Create and activate a virtual environment

Windows PowerShell:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
```

macOS / Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

## 4. Install libraries

```bash
pip install -r requirements.txt
```

## 5. Configure administrator login

The admin endpoint is disabled until a password hash is configured.

Create a hash using this command:

```bash
python -c "from werkzeug.security import generate_password_hash; print(generate_password_hash('Choose-A-Strong-Password'))"
```

Copy the generated hash and set environment variables before starting Flask.

Windows PowerShell:

```powershell
$env:ADMIN_USERNAME="admin"
$env:ADMIN_PASSWORD_HASH="PASTE_GENERATED_HASH_HERE"
$env:FLASK_SECRET_KEY="replace-with-a-long-random-secret"
```

macOS / Linux:

```bash
export ADMIN_USERNAME="admin"
export ADMIN_PASSWORD_HASH="PASTE_GENERATED_HASH_HERE"
export FLASK_SECRET_KEY="replace-with-a-long-random-secret"
```

Use your chosen password at the admin login form. Do not put real credentials in HTML or JavaScript, and do not commit secrets to source control.

## 6. Run the website

```bash
python app.py
```

Open this address in your browser:

`http://127.0.0.1:5000`

## 7. Run customer segmentation

1. Download the Mall Customers CSV dataset from Kaggle.
2. Open the website and go to Dashboard.
3. Select the CSV file.
4. Click **Run clustering**.
5. Review the customer count, averages, five cluster summaries, scatter plot, distribution chart and table preview.

The backend validates the three required columns, converts them to numeric values, excludes rows with missing or invalid feature values, applies `StandardScaler`, and fits `KMeans(n_clusters=5, random_state=42, n_init=10)`.

## 8. Admin section

Set the environment variables described above, then sign in using the configured admin username and password. The admin overview displays the latest upload metadata available in that browser session.

## Notes and limitations

- CSV data is processed in memory and is not permanently saved. SQLite is not required for this mini-project version.
- The admin overview stores only upload metadata in the signed session; it does not provide a persistent upload history.
- The scatter plot uses the first 100 valid rows returned by the backend for a responsive preview. Cluster summaries are calculated from all valid rows.
- Cluster numbers are arbitrary labels. Cluster 0 is not inherently better or worse than Cluster 1.
- The short marketing suggestions are prompts for interpretation, not verified customer profiles or business recommendations.
- Chart.js and Google Fonts are loaded from CDNs, so those visual resources require an internet connection.
- The built-in Flask development server is for local testing only. Use HTTPS, a production WSGI server, secure session settings, and appropriate access controls before public deployment.
- Replace the student and contact placeholders in `templates/index.html` before submitting or presenting.

## Project structure

```text
customer_segmentation_website/
├── app.py
├── requirements.txt
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── script.js
```
