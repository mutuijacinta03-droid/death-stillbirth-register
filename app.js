const REGISTER_STORAGE_KEY = "death_stillbirth_notification_register_v1";

let records = JSON.parse(localStorage.getItem(REGISTER_STORAGE_KEY)) || [];

const notificationForm = document.getElementById("notificationForm");
const eventDateInput = document.getElementById("eventDate");
const registerBody = document.getElementById("registerBody");

const searchInput = document.getElementById("searchInput");
const outcomeFilter = document.getElementById("outcomeFilter");
const statusFilter = document.getElementById("statusFilter");

eventDateInput.valueAsDate = new Date();

function saveRecords() {
  localStorage.setItem(REGISTER_STORAGE_KEY, JSON.stringify(records));
}

function render() {
  const query = searchInput.value.toLowerCase();
  const oFilter = outcomeFilter.value;
  const sFilter = statusFilter.value;

  const pendingCount = records.filter(r => r.status === "Pending").length;
  const notifiedCount = records.filter(r => r.status === "Notified").length;
  const completedCount = records.filter(r => r.status === "Completed").length;

  document.getElementById("totalCasesKpi").textContent = records.length;
  document.getElementById("pendingCasesKpi").textContent = pendingCount;
  document.getElementById("notifiedCasesKpi").textContent = notifiedCount;
  document.getElementById("completedCasesKpi").textContent = completedCount;

  const filtered = records.filter((rec) => {
    const matchesQuery =
      rec.serialNo.toLowerCase().includes(query) ||
      rec.outcome.toLowerCase().includes(query) ||
      rec.subjectName.toLowerCase().includes(query) ||
      rec.unit.toLowerCase().includes(query) ||
      rec.cause.toLowerCase().includes(query) ||
      rec.informant.toLowerCase().includes(query) ||
      rec.permitRef.toLowerCase().includes(query) ||
      rec.remarks.toLowerCase().includes(query);
    const matchesOutcome = oFilter === "ALL" || rec.outcome === oFilter;
    const matchesStatus = sFilter === "ALL" || rec.status === sFilter;
    return matchesQuery && matchesOutcome && matchesStatus;
  });

  registerBody.innerHTML = filtered.map((rec) => `
    <tr>
      <td><strong>${rec.serialNo}</strong></td>
      <td><span class="outcome-pill">${rec.outcome}</span></td>
      <td>${rec.subjectName}</td>
      <td>${rec.sex}</td>
      <td>${rec.age}</td>
      <td>${rec.eventDate}</td>
      <td>${rec.unit}</td>
      <td>${rec.cause}</td>
      <td>${rec.informant}</td>
      <td>${rec.permitRef || "-"}</td>
      <td><span class="badge ${rec.status}">${rec.status}</span></td>
      <td style="white-space:nowrap;">
        <button class="btn btn-secondary btn-sm" onclick="cycleStatus('${rec.id}')">Next Status</button>
        <button class="btn btn-danger btn-sm" onclick="deleteRecord('${rec.id}')">Delete</button>
      </td>
    </tr>
  `).join("");
}

notificationForm.addEventListener("submit", (e) => {
  e.preventDefault();

  records.unshift({
    id: crypto.randomUUID(),
    serialNo: document.getElementById("serialNo").value.trim().toUpperCase(),
    outcome: document.getElementById("outcomeType").value,
    subjectName: document.getElementById("subjectName").value.trim(),
    sex: document.getElementById("sexSelect").value,
    age: document.getElementById("ageValue").value.trim(),
    eventDate: eventDateInput.value,
    unit: document.getElementById("unitName").value,
    cause: document.getElementById("causeText").value.trim(),
    informant: document.getElementById("informantName").value.trim(),
    status: document.getElementById("notificationStatus").value,
    permitRef: document.getElementById("permitRef").value.trim(),
    remarks: document.getElementById("remarksInput").value.trim()
  });

  saveRecords();
  notificationForm.reset();
  eventDateInput.valueAsDate = new Date();
  render();
});

window.cycleStatus = (id) => {
  const order = ["Pending", "Notified", "Completed"];
  records = records.map((rec) => {
    if (rec.id !== id) return rec;
    const next = order[(order.indexOf(rec.status) + 1) % order.length];
    return { ...rec, status: next };
  });
  saveRecords();
  render();
};

window.deleteRecord = (id) => {
  records = records.filter((rec) => rec.id !== id);
  saveRecords();
  render();
};

document.getElementById("exportRegisterBtn").addEventListener("click", () => {
  if (!records.length) return alert("No notification records to export.");
  const headers = [
    "Serial / Ref No.", "Outcome Type", "Name / Ref", "Sex", "Age / Gestation",
    "Event Date", "Unit", "Underlying / Primary Cause", "Next of Kin / Informant",
    "Permit / Ref", "Notification Status", "Remarks"
  ];
  const rows = records.map((rec) => [
    rec.serialNo,
    rec.outcome,
    rec.subjectName,
    rec.sex,
    rec.age,
    rec.eventDate,
    rec.unit,
    rec.cause,
    rec.informant,
    rec.permitRef,
    rec.status,
    rec.remarks
  ]);
  const csv = [headers, ...rows]
    .map(row => row.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `death-stillbirth-register-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
});

document.getElementById("resetRegisterBtn").addEventListener("click", () => {
  if (confirm("Delete all logged death and stillbirth notification entries?")) {
    records = [];
    saveRecords();
    render();
  }
});

searchInput.addEventListener("input", render);
outcomeFilter.addEventListener("change", render);
statusFilter.addEventListener("change", render);

render();