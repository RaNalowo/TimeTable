// static/js/master_data/semesters.js
// Page script.

let editingSemesterId = null;
let semesterIsAdmin = false;

const SEMESTER_NAME_RE = /^(\d{4})\s+(Fall|Spring|Summer)$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Required-ness is declared in the HTML (`required`); this adds the format rules.
function validateSemesterForm() {
  const form = document.getElementById("semesterForm");
  let ok = validateRequired(form);

  const nameEl = document.getElementById("name");
  const startEl = document.getElementById("start_date");
  const endEl = document.getElementById("end_date");

  const name = nameEl.value.trim();
  if (name && !SEMESTER_NAME_RE.test(name)) {
    setFieldError(nameEl, "Format must be like '2025 Fall' or '2026 Spring'.");
    ok = false;
  }

  [[startEl, "Start"], [endEl, "End"]].forEach(([el]) => {
    const v = el.value.trim();
    if (v && !DATE_RE.test(v)) {
      setFieldError(el, "Date must be in format YYYY-MM-DD (e.g., 2026-09-01).");
      ok = false;
    }
  });

  const s = startEl.value.trim();
  const e = endEl.value.trim();
  if (s && e && DATE_RE.test(s) && DATE_RE.test(e) && s >= e) {
    setFieldError(endEl, "End date must be after start date.");
    ok = false;
  }

  return ok;
}

async function initSemestersPage() {
  const table = document.getElementById("semesterTable");
  if (!table) return;

  const token = getToken();
  if (!token) { window.location.href = "/login.html"; return; }

  const meRes = await apiFetch(API + "/auth/me", { headers: { "Authorization": "Bearer " + token } });
  if (!meRes.ok) { localStorage.clear(); window.location.href = "/login.html"; return; }
  const me = await meRes.json();
  semesterIsAdmin = me.roles.includes("admin");

  const formPanel = document.getElementById("formPanel");
  const accessMsg = document.getElementById("accessMsg");
  const actionCol = document.getElementById("actionCol");

  if (semesterIsAdmin) {
    formPanel.style.display = "block";
    accessMsg.textContent = "";
  } else {
    formPanel.style.display = "none";
    actionCol.style.display = "none";
    accessMsg.textContent = "Read-only. Only admins can modify semesters.";
  }

  const form = document.getElementById("semesterForm");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!validateSemesterForm()) return;

    const name = document.getElementById("name").value.trim();
    const start_date = document.getElementById("start_date").value.trim();
    const end_date = document.getElementById("end_date").value.trim();

    const m = name.match(SEMESTER_NAME_RE);
    const academic_year = parseInt(m[1], 10);
    const term = m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase();

    const payload = { name, academic_year, term, start_date, end_date };

    const url = editingSemesterId ? API + "/semesters/" + editingSemesterId : API + "/semesters";
    const method = editingSemesterId ? "PUT" : "POST";

    const r = await apiFetch(url, {
      method,
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + getToken() },
      body: JSON.stringify(payload),
    });
    const data = await r.json();

    if (!r.ok) {
      if (r.status === 422 && Array.isArray(data.detail)) {
        const field = data.detail[0].loc[data.detail[0].loc.length - 1];
        const map = { "name": "name", "academic_year": "name", "term": "name", "start_date": "start_date", "end_date": "end_date" };
        setFieldError(map[field] || "name", data.detail[0].msg);
      } else {
        const detail = typeof data.detail === "string" ? data.detail : "Failed";
        if (detail.toLowerCase().includes("name")) {
          setFieldError("name", detail);
        } else {
          showNotice(detail, "error");
        }
      }
      return;
    }

    showNotice(editingSemesterId ? "Semester updated successfully" : "Semester created successfully", "success");

    editingSemesterId = null;
    document.getElementById("formSubmitBtn").textContent = "Save Semester";
    document.getElementById("formTitle").textContent = "Add Semester";
    form.reset();
    clearFormErrors(form);

    loadSemesters();
  });

  loadSemesters();
}

async function loadSemesters() {
  const tbody = document.getElementById("semesterTable");
  if (!tbody) return;

  const res = await apiFetch(API + "/semesters", { headers: { "Authorization": "Bearer " + getToken() } });
  if (!res.ok) { tbody.innerHTML = `<tr><td colspan="5">Failed to load semesters</td></tr>`; return; }
  const semesters = await res.json();

  const active = semesters.find(s => s.is_active);
  document.getElementById("activeSemesterLabel").textContent = active ? `Active: ${active.name}` : "No active semester";

  if (semesters.length === 0) { tbody.innerHTML = `<tr><td colspan="5" class="empty-row">No semesters yet.</td></tr>`; return; }

  tbody.innerHTML = semesters.map(s => `
    <tr>
      <td><b>${escapeHTML(s.name)}</b></td>
      <td>${s.start_date}</td>
      <td>${s.end_date}</td>
      <td><span class="badge ${s.is_active ? "badge-active" : "badge-inactive"}">${s.is_active ? "Active" : "Inactive"}</span></td>
      ${semesterIsAdmin ? `
        <td>
          <button class="btn-edit" onclick="editSemester(${s.id})">Edit</button>
          <button class="btn-activate" onclick="activateSemester(${s.id})" ${s.is_active ? "disabled" : ""}>${s.is_active ? "Active" : "Set Active"}</button>
          <button class="btn-del" onclick="deleteSemester(${s.id})">Delete</button>
        </td>
      ` : `<td></td>`}
    </tr>
  `).join("");
}

async function editSemester(id) {
  const res = await apiFetch(API + "/semesters", { headers: { "Authorization": "Bearer " + getToken() } });
  if (!res.ok) return;
  const list = await res.json();
  const s = list.find(x => x.id === id);
  if (!s) return;

  clearFormErrors(document.getElementById("semesterForm"));

  document.getElementById("name").value = s.name;
  document.getElementById("start_date").value = s.start_date;
  document.getElementById("end_date").value = s.end_date;

  editingSemesterId = id;
  document.getElementById("formTitle").textContent = "Edit Semester";
  document.getElementById("formSubmitBtn").textContent = "Update Semester";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function activateSemester(id) {
  const res = await apiFetch(API + "/semesters/" + id + "/activate", { method: "POST", headers: { "Authorization": "Bearer " + getToken() } });
  const data = await res.json();
  if (!res.ok) { showNotice(data.detail || "Failed to activate", "error"); return; }
  loadSemesters();
}

async function deleteSemester(id) {
  const ok = await showConfirm("Delete Semester", "Are you sure you want to delete this semester? This cannot be undone.");
  if (!ok) return;

  const res = await apiFetch(API + "/semesters/" + id, { method: "DELETE", headers: { "Authorization": "Bearer " + getToken() } });
  const data = await res.json();
  if (!res.ok) { showNotice(data.detail || "Delete failed", "error"); return; }
  showNotice("Semester deleted", "success");
  loadSemesters();
}

document.addEventListener("DOMContentLoaded", initSemestersPage);