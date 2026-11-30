// static/js/master_data/courses.js
// Page script.

let editingCourseId = null;
let isAdminCourse = false;
let courseDeptCache = []; // 存放 Departments 和它们的嵌套 Programs
let allCoursesCache = []; // 存放所有课程，用于前端过滤

// Required-ness is declared in the HTML (`required`); this adds the number-range rules.
function validateCourseForm() {
  const form = document.getElementById("courseForm");
  let ok = validateRequired(form);

  const rules = [
    ["credits", 1, 30, "Credits must be between 1 and 30."],
    ["total_hours", 1, 20, "Total hours must be between 1 and 20."],
    ["lecture_hours", 0, 20, "Must be between 0 and 20."],
    ["practice_hours", 0, 20, "Must be between 0 and 20."],
    ["lab_hours", 0, 20, "Must be between 0 and 20."],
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
  return ok;
}

function setFormMsg(text, ok) {
  const msg = document.getElementById("formMsg");
  if (!msg) return;
  msg.textContent = text;
  msg.style.color = ok ? "var(--success-text)" : "var(--danger)";
}

// 联动：Department -> Program
function onCourseDeptChange() {
  const deptName = document.getElementById("department").value;
  const progSel = document.getElementById("program_id");
  const trackSel = document.getElementById("track");

  progSel.innerHTML = `<option value="">-- Select program --</option>`;
  trackSel.innerHTML = `<option value="">-- Select track --</option>`;

  if (!deptName) return;

  const dept = courseDeptCache.find(d => d.name === deptName);
  if (dept) {
    progSel.innerHTML += dept.programs.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
  }
}

// 联动：Program -> Track
function onCourseProgramChange() {
  const progId = parseInt(document.getElementById("program_id").value, 10);
  const trackSel = document.getElementById("track");
  trackSel.innerHTML = `<option value="">-- Select track --</option>`;

  if (!progId) return;

  apiFetch(API + "/programs", { headers: { "Authorization": "Bearer " + getToken() } })
    .then(res => res.json())
    .then(progs => {
      const prog = progs.find(p => p.id === progId);
      if (prog && prog.tracks) {
        const tracks = prog.tracks.split(",").map(t => t.trim()).filter(Boolean);
        tracks.forEach(t => {
          trackSel.innerHTML += `<option value="${t}">${t}</option>`;
        });
      }
    });
}

function onElectiveChange() {
  const isChecked = document.getElementById("is_elective").checked;
  const trackSel = document.getElementById("track");

  if (isChecked) {
    trackSel.disabled = false;
    onCourseProgramChange();
  } else {
    trackSel.disabled = true;
    trackSel.value = "";
    document.getElementById("trackMsg").textContent = "";
  }
}

async function initCoursesPage() {
  const table = document.getElementById("courseTable");
  if (!table) return;

  const token = getToken();
  if (!token) { window.location.href = "/login.html"; return; }

  const meRes = await apiFetch(API + "/auth/me", { headers: { "Authorization": "Bearer " + token } });
  if (!meRes.ok) { localStorage.clear(); window.location.href = "/login.html"; return; }
  const me = await meRes.json();
  isAdminCourse = me.roles.includes("admin");

  const formPanel = document.getElementById("formPanel");
  const accessMsg = document.getElementById("accessMsg");
  const actionCol = document.getElementById("actionCol");

  if (isAdminCourse) {
    if (formPanel) formPanel.style.display = "block";
    if (accessMsg) accessMsg.textContent = "";
  } else {
    if (formPanel) formPanel.style.display = "none";
    if (actionCol) actionCol.style.display = "none";
    if (accessMsg) accessMsg.textContent = "You have read-only access.";
  }

  try {
    const deptRes = await apiFetch(API + "/student-groups/departments", { headers: { "Authorization": "Bearer " + token } });
    if (deptRes.ok) {
      courseDeptCache = await deptRes.json();
    }

    const filterSel = document.getElementById("filterProgram");
    if (filterSel) {
      const uniqueProgs = new Map();
      courseDeptCache.forEach(d => d.programs.forEach(p => uniqueProgs.set(p.id, p.name)));
      uniqueProgs.forEach((name) => {
        filterSel.innerHTML += `<option value="${name}">${name}</option>`;
      });
    }
  } catch (e) {
    console.error("Failed to load departments", e);
  }

  const form = document.getElementById("courseForm");
  if (form) {
    form.addEventListener("input", () => setFormMsg("", true));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setFormMsg("", true);

      if (!validateCourseForm()) return;

      const payload = {
        course_code: document.getElementById("course_code").value.trim(),
        course_name: document.getElementById("course_name").value.trim(),
        program_id: parseInt(document.getElementById("program_id").value, 10),
        credits: parseInt(document.getElementById("credits").value.trim(), 10),
        semester_level: document.getElementById("semester_level").value.trim() || null,
        total_hours: parseInt(document.getElementById("total_hours").value.trim(), 10),
        lecture_hours: parseInt(document.getElementById("lecture_hours").value.trim() || "0", 10),
        practice_hours: parseInt(document.getElementById("practice_hours").value.trim() || "0", 10),
        lab_hours: parseInt(document.getElementById("lab_hours").value.trim() || "0", 10),
        is_elective: document.getElementById("is_elective").checked,
        track: document.getElementById("is_elective").checked ? (document.getElementById("track").value.trim() || null) : null,
        department: document.getElementById("department").value || null,
      };

      const sum = payload.lecture_hours + payload.practice_hours + payload.lab_hours;
      if (sum !== payload.total_hours) {
        setFieldError("total_hours", `Lecture + Practice + Lab = ${sum}, must equal Total Hours (${payload.total_hours}).`);
        ["lecture_hours", "practice_hours", "lab_hours"].forEach(id => _fieldBox(document.getElementById(id)).classList.add("field-error"));
        return;
      }

      const url = editingCourseId ? API + "/courses/" + editingCourseId : API + "/courses";
      const method = editingCourseId ? "PUT" : "POST";

      const r = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + getToken() },
        body: JSON.stringify(payload),
      });
      const data = await r.json();

      if (!r.ok) {
        const detail = data.detail || "Failed";
        if (detail.toLowerCase().includes("already exists")) {
          setFieldError("course_code", detail);
        } else {
          showNotice(detail, "error");
        }
        return;
      }

      setFormMsg(editingCourseId ? "Course updated successfully" : "Course added successfully", true);

      editingCourseId = null;
      document.getElementById("formSubmitBtn").textContent = "Save Course";
      document.getElementById("formTitle").textContent = "Add Course";
      form.reset();
      onCourseDeptChange();
      onElectiveChange();
      clearFormErrors(form);

      loadCourses();
    });
  }

  loadCourses();
}

async function loadCourses() {
  const tbody = document.getElementById("courseTable");
  if (!tbody) return;

  const res = await apiFetch(API + "/courses", { headers: { "Authorization": "Bearer " + getToken() } });
  if (!res.ok) { tbody.innerHTML = `<tr><td colspan="10">Failed to load courses</td></tr>`; return; }
  allCoursesCache = await res.json();

  applyCourseFilters();
}

function applyCourseFilters() {
  const tbody = document.getElementById("courseTable");
  if (!tbody) return;

  const searchQ = document.getElementById("courseFilter").value.toLowerCase();
  const filterProg = document.getElementById("filterProgram").value;

  let filtered = allCoursesCache;

  if (filterProg !== "all") {
    filtered = filtered.filter(c => c.program_name === filterProg);
  }
  if (searchQ) {
    filtered = filtered.filter(c =>
      c.course_code.toLowerCase().includes(searchQ) ||
      c.course_name.toLowerCase().includes(searchQ)
    );
  }

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-row">No courses found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(c => {
    const split = `${c.lecture_hours}L + ${c.practice_hours}P + ${c.lab_hours}Lab`;
    const typeBadge = c.is_elective
        ? `<span class="badge badge-green">Elective</span>`
        : `<span class="badge badge-gray">Core</span>`;
    const trackBadge = c.track ? `<span class="badge badge-indigo">${c.track}</span>` : "-";

    return `
      <tr>
        <td><b>${escapeHTML(c.course_code)}</b></td>
        <td>${escapeHTML(c.course_name)}</td>
        <td><span class="badge">${escapeHTML(c.program_name || "-")}</span></td>
        <td>${c.credits} ECTS</td>
        <td>${escapeHTML(c.semester_level || "-")}</td>
        <td><span class="split">${escapeHTML(split)}</span></td>
        <td>${typeBadge}</td>
        <td>${trackBadge}</td>
        <td>${c.department ? `<span class="badge">${escapeHTML(c.department)}</span>` : "-"}</td>
        ${isAdminCourse ? `
          <td>
            <button class="btn-edit" onclick="editCourse(${c.id})">Edit</button>
            <button class="btn-del" onclick="deleteCourse(${c.id})">Delete</button>
          </td>
        ` : `<td></td>`}
      </tr>
    `;
  }).join("");
}

async function editCourse(id) {
  const c = allCoursesCache.find(x => x.id === id);
  if (!c) return;

  clearFormErrors(document.getElementById("courseForm"));
  setFormMsg("", true);

  let targetDept = "";
  courseDeptCache.forEach(d => {
    if (d.programs.some(p => p.id === c.program_id)) {
      targetDept = d.name;
    }
  });
  document.getElementById("department").value = targetDept || "";
  onCourseDeptChange();

  document.getElementById("program_id").value = c.program_id || "";

  document.getElementById("course_code").value = c.course_code;
  document.getElementById("course_name").value = c.course_name;
  document.getElementById("credits").value = c.credits;
  document.getElementById("semester_level").value = c.semester_level || "";
  document.getElementById("total_hours").value = c.total_hours;
  document.getElementById("lecture_hours").value = c.lecture_hours;
  document.getElementById("practice_hours").value = c.practice_hours;
  document.getElementById("lab_hours").value = c.lab_hours;
  document.getElementById("is_elective").checked = c.is_elective;

  onElectiveChange();
  document.getElementById("track").value = c.track || "";

  editingCourseId = id;
  document.getElementById("formTitle").textContent = "Edit Course";
  document.getElementById("formSubmitBtn").textContent = "Update Course";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteCourse(id) {
  const ok = await showConfirm("Delete Course", "Are you sure you want to delete this course? This cannot be undone.");
  if (!ok) return;
  const res = await apiFetch(API + "/courses/" + id, { method: "DELETE", headers: { "Authorization": "Bearer " + getToken() } });
  const data = await res.json();
  if (!res.ok) { showNotice(data.detail || "Delete failed", "error"); return; }
  showNotice("Course deleted", "success");
  loadCourses();
}

function filterCourses() {
  applyCourseFilters();
}

document.addEventListener("DOMContentLoaded", initCoursesPage);