const fileInput = document.getElementById("csvFile");
const runBtn = document.getElementById("runBtn");
const statusBox = document.getElementById("status");
const results = document.getElementById("results");
let scatterChart = null;
let distributionChart = null;

const palette = ["#39d8ee", "#3188ff", "#b18cff", "#ffb35c", "#ff6f91"];
const insights = [
  "Review this group's average income and spending before designing an offer.",
  "Consider value-focused offers based on this group's spending pattern.",
  "Explore premium or loyalty campaigns if income and spending averages are high.",
  "Consider engagement campaigns suited to this group's spending behaviour.",
  "Use the group's averages to test a relevant, measurable campaign."
];

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  document.getElementById("fileName").textContent = file ? file.name : "";
  runBtn.disabled = !file;
  results.classList.add("hidden");
  setStatus("");
});

runBtn.addEventListener("click", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  const formData = new FormData();
  formData.append("file", file);
  runBtn.disabled = true;
  runBtn.textContent = "Analysing…";
  setStatus("Running data validation and K-Means clustering…");
  try {
    const response = await fetch("/api/cluster", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Analysis failed.");
    renderResults(data);
    setStatus(`Analysis complete: ${data.total_customers} valid customer records processed.`);
    results.classList.remove("hidden");
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    runBtn.disabled = !fileInput.files.length;
    runBtn.textContent = currentLanguage === "ta" ? "குழுவாக்கத்தை இயக்கு →" : "Run clustering →";
  }
});

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle("error", isError);
}

function renderResults(data) {
  document.getElementById("totalCustomers").textContent = data.total_customers.toLocaleString();
  document.getElementById("clusterCount").textContent = data.cluster_count;
  document.getElementById("avgIncome").textContent = data.average_income;
  document.getElementById("avgSpending").textContent = data.average_spending;

  const rows = document.getElementById("clusterRows");
  rows.innerHTML = "";
  data.clusters.forEach((c, index) => {
    const tr = document.createElement("tr");
    const cells = [
      `<span class="cluster-pill">Cluster ${c.cluster}</span>`,
      c.customers, c.avg_age, c.avg_income, c.avg_spending,
      insights[c.cluster] || "Review the group's average values to develop a suitable campaign."
    ];
    cells.forEach(value => {
      const td = document.createElement("td");
      if (typeof value === "string" && value.startsWith("<span")) td.innerHTML = value;
      else td.textContent = value;
      tr.appendChild(td);
    });
    rows.appendChild(tr);
  });

  const previewRows = document.getElementById("previewRows");
  previewRows.innerHTML = "";
  data.preview.forEach(r => {
    const tr = document.createElement("tr");
    [r.age, r.income, r.spending, `Cluster ${r.cluster}`].forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });
    previewRows.appendChild(tr);
  });

  const datasets = data.clusters.map(c => ({
    label: `Cluster ${c.cluster}`,
    data: data.preview.filter(p => p.cluster === c.cluster).map(p => ({ x: p.income, y: p.spending })),
    backgroundColor: palette[c.cluster],
    pointRadius: 5,
    pointHoverRadius: 7
  }));
  if (scatterChart) scatterChart.destroy();
  scatterChart = new Chart(document.getElementById("scatterChart"), {
    type: "scatter",
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: "#a9bed0", usePointStyle: true, boxWidth: 7 } } },
      scales: {
        x: { title: { display: true, text: "Annual income (k$)", color: "#91a7bd" }, ticks: { color: "#91a7bd" }, grid: { color: "#1d3449" } },
        y: { title: { display: true, text: "Spending score", color: "#91a7bd" }, ticks: { color: "#91a7bd" }, grid: { color: "#1d3449" } }
      }
    }
  });

  if (distributionChart) distributionChart.destroy();
  distributionChart = new Chart(document.getElementById("distributionChart"), {
    type: "doughnut",
    data: {
      labels: data.clusters.map(c => `Cluster ${c.cluster}`),
      datasets: [{ data: data.clusters.map(c => c.customers), backgroundColor: palette, borderColor: "#0d1b2d", borderWidth: 4 }]
    },
    options: { responsive: true, cutout: "66%", plugins: { legend: { position: "bottom", labels: { color: "#a9bed0", padding: 14, usePointStyle: true, boxWidth: 7 } } } }
  });
}

let currentLanguage = "en";
document.getElementById("languageSelect").addEventListener("change", event => {
  currentLanguage = event.target.value;
  document.querySelectorAll("[data-en][data-ta]").forEach(element => {
    const value = element.dataset[currentLanguage];
    if (value !== undefined) element.innerHTML = value;
  });
});

const adminForm = document.getElementById("adminForm");
adminForm.addEventListener("submit", async event => {
  event.preventDefault();
  const status = document.getElementById("adminStatus");
  status.textContent = "Signing in…";
  status.classList.remove("error");
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: document.getElementById("adminUser").value,
        password: document.getElementById("adminPass").value
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Login failed.");
    status.textContent = data.message;
    await loadAdminOverview();
  } catch (error) {
    status.textContent = error.message;
    status.classList.add("error");
  }
});

async function loadAdminOverview() {
  const response = await fetch("/api/admin/overview");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not load admin overview.");
  document.getElementById("adminData").textContent = JSON.stringify(data, null, 2);
  document.getElementById("adminPanel").classList.remove("hidden");
}

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  document.getElementById("adminPanel").classList.add("hidden");
  document.getElementById("adminStatus").textContent = "Signed out.";
});
