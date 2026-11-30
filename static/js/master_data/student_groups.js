// static/js/master_data/student_groups.js
// Page script.

let editingGroupId = null;
let groupIsAdmin = false;
let departmentsCache = [];
let programsCache = [];

function onDepartmentChange() {
  const deptName = document.getElementById("department").value;
  const progSel = document.getElementById("program");
  const trackSel = document.getElementById("track");

  progSel.innerHTML = `<option value="">-- Select program --</option>`;
  trackSel.innerHTML = `<option value="">-- Select track --</option>`;
  trackSel.disabled = true;

  if (!deptName) return;

  const dept = departmentsCache.find(d => d.name === deptName);
  if (dept) {
    progSel.innerHTML += dept.programs.map(p => `<option value="${p.name}">${p.name}</option>`).join("");
  }
}

function onGroupProgramChange() {
  const progName = document.getElementById("program").value;
  const trackSel = document.getElementById("track");
  trackSel.innerHTML = `<option value="">-- Select track --</option>`;

  if (!progName) { trackSel.disabled = true; return; }

  const prog = programsCache.find(p => p.program_name === progName);
  if (prog && prog.tracks) {
    const tracks = prog.tracks.split(",").map(t => t.trim()).filter(Boolean);
    if (tracks.length > 0) {
      tracks.forEach(t => {
        trackSel.innerHTML += `<option value="${t}">${t}</option>`;
      });
      trackSel.disabled = false;
    } else {
      trackSel.disabled = true;
    }
  } else {
    trackSel.disabled = true;
  }
}

// Required-ness is declared in the HTML (`required`); this adds the format / range rules.
function validateGroupForm() {
  const form = document.getElementById("groupForm");
  let ok = validateRequired(form);

  const codeEl = document.getElementById("group_code");
  const code = codeEl.value.trim();
  if (code && !/^(IS|CS)-\d{2}-[A-Z]+$/i.test(code)) {
    setFieldError(codeEl, "Format must be like IS-23-AI or CS-24-BACK.");
    ok = false;
  }

  const rules = [
    ["year_override", 1, 10, "Year override must be between 1 and 10."],
    ["student_count", 1, 500, "Student count must be between 1 and 500."],
  ];
  rules.forEach(([id, min, max, text]) => {
    const el = document.getElementById(id);
    const v = el.value.trim();
    if (!v) return;
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) {
      setFieldError(el, text);
      ok = false;
    }
  });

  const subEl = document.getElementById("sub_group_count");
  const sub = Number(subEl.value);
  if (!Number.isInteger(sub) || sub < 1) {
    setFieldError(subEl, "Must be at least 1.");
    ok = false;
  }

  return ok;
}

async function initStudentGroupsPage() {
  const table = document.getElementById("groupTable");
  if (!table) return;

  const token = getToken();
  if (!token) { window.location.href = "/login.html"; return; }

  const meRes = await apiFetch(API + "/auth/me", { headers: { "Authorization": "Bearer " + token } });
  if (!meRes.ok) { localStorage.clear(); window.location.href = "/login.html"; return; }
  const me = await meRes.json();
  groupIsAdmin = me.roles.includes("admin");

  const formPanel = document.getElementById("formPanel");
  const accessMsg = document.getElementById("accessMsg");
  const actionCol = document.getElementById("actionCol");

  if (groupIsAdmin) {
    formPanel.style.display = "block";
    accessMsg.textContent = "";
  } else {
    formPanel.style.display = "none";
    actionCol.style.display = "none";
    accessMsg.textContent = "Read-only. Only admins can modify student groups.";
  }

  try {
    const deptRes = await apiFetch(API + "/student-groups/departments", { headers: { "Authorization": "Bearer " + token } });
    if (deptRes.ok) {
      departmentsCache = await deptRes.json();
      const deptSel = document.getElementById("department");
      deptSel.innerHTML = `<option value="">-- Select department --</option>` +
        departmentsCache.map(d => `<option value="${d.name}">${d.name}</option>`).join("");
    }

    const progRes = await apiFetch(API + "/programs", { headers: { "Authorization": "Bearer " + token } });
    if (progRes.ok) {
      programsCache = await progRes.json();
    }
  } catch (e) { console.error(e); }

  const form = document.getElementById("groupForm");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!validateGroupForm()) return;

    const groupCode = document.getElementById("group_code").value.trim();
    const programName = document.getElementById("program").value;
    const track = document.getElementById("track").value.trim() || null;
    const yearOverrideStr = document.getElementById("year_override").value.trim();
    const studentCountStr = document.getElementById("student_count").value.trim();

    const parts = groupCode.split("-");
    const enrollment_year = parts.length >= 2 ? 2000 + parseInt(parts[1], 10) : null;
    const year_override = yearOverrideStr ? parseInt(yearOverrideStr, 10) : null;
    const student_count = parseInt(studentCountStr, 10);

    const payload = {
      group_code: groupCode,
      program: programName || null,
      track: track,
      enrollment_year: enrollment_year,
      year_override: year_override,
      student_count: student_count,
      sub_group_count: Number(document.getElementById("sub_group_count").value),
    };

    const url = editingGroupId ? API + "/student-groups/" + editingGroupId : API + "/student-groups";
    const method = editingGroupId ? "PUT" : "POST";

    const r = await apiFetch(url, {
      method,
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + getToken() },
      body: JSON.stringify(payload),
    });
    const data = await r.json();

    if (!r.ok) {
      showNotice(data.detail || "Failed", "error");
      return;
    }

    showNotice(editingGroupId ? "Student group updated" : "Student group created", "success");

    editingGroupId = null;
    document.getElementById("formSubmitBtn").textContent = "Save Group";
    document.getElementById("formTitle").textContent = "Add Student Group";
    form.reset();
    onDepartmentChange();
    clearFormErrors(form);

    loadStudentGroups();
  });

  loadStudentGroups();
}

async function loadStudentGroups() {
  const tbody = document.getElementById("groupTable");
  if (!tbody) return;

  const res = await apiFetch(API + "/student-groups", { headers: { "Authorization": "Bearer " + getToken() } });
  if (!res.ok) { tbody.innerHTML = `<tr><td colspan="8">Failed to load groups</td></tr>`; return; }
  const groups = await res.json();

  document.getElementById("countLabel").textContent = `${groups.length} group(s)`;

  if (groups.length === 0) { tbody.innerHTML = `<tr><td colspan="8" class="empty-row">No groups yet.</td></tr>`; return; }

  tbody.innerHTML = groups.map(g => {
    let currentYear = g.current_year ? `Year ${g.current_year}` : "-";
    if (g.year_override) currentYear += ` <span class="override-tag">(override)</span>`;

    return `
      <tr>
        <td><b>${escapeHTML(g.group_code)}</b></td>
        <td>${g.program ? `<span class="badge">${escapeHTML(g.program)}</span>` : "-"}</td>
        <td>${g.track ? `<span class="badge badge-sky">${escapeHTML(g.track)}</span>` : "-"}</td>
        <td>${g.department ? `<span class="badge badge-indigo">${escapeHTML(g.department)}</span>` : "-"}</td>
        <td>${g.enrollment_year || "-"}</td>
        <td>${currentYear}</td>
        <td>${g.student_count}</td>
        ${groupIsAdmin ? `
          <td>
            <button class="btn-edit" onclick="editGroup(${g.id})">Edit</button>
            <button class="btn-del" onclick="deleteGroup(${g.id})">Delete</button>
          </td>
        ` : `<td></td>`}
      </tr>
    `;
  }).join("");
}

async function editGroup(id) {
  const res = await apiFetch(API + "/student-groups", { headers: { "Authorization": "Bearer " + getToken() } });
  if (!res.ok) return;
  const list = await res.json();
  const g = list.find(x => x.id === id);
  if (!g) return;

  clearFormErrors(document.getElementById("groupForm"));

  document.getElementById("group_code").value = g.group_code;
  document.getElementById("student_count").value = g.student_count;
  document.getElementById("sub_group_count").value = g.sub_group_count;
  document.getElementById("year_override").value = g.year_override || "";

  const dept = departmentsCache.find(d => d.programs.some(p => p.name === g.program));
  document.getElementById("department").value = dept ? dept.name : "";
  onDepartmentChange();

  document.getElementById("program").value = g.program || "";
  onGroupProgramChange();

  document.getElementById("track").value = g.track || "";

  editingGroupId = id;
  document.getElementById("formTitle").textContent = "Edit Student Group";
  document.getElementById("formSubmitBtn").textContent = "Update Group";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteGroup(id) {
  const ok = await showConfirm("Delete Student Group", "Are you sure you want to delete this group? This cannot be undone.");
  if (!ok) return;

  const res = await apiFetch(API + "/student-groups/" + id, { method: "DELETE", headers: { "Authorization": "Bearer " + getToken() } });
  const data = await res.json();
  if (!res.ok) { showNotice(data.detail || "Delete failed", "error"); return; }
  showNotice("Student group deleted", "success");
  loadStudentGroups();
}

function filterGroups() {
  const el = document.getElementById("groupFilter");
  if (!el) return;
  const q = el.value.toLowerCase();
  document.querySelectorAll("#groupTable tr").forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? "" : "none";
  });
}

document.addEventListener("DOMContentLoaded", initStudentGroupsPage);