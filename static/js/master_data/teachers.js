// static/js/master_data/teachers.js
// Page script.

let editingTeacherId = null;
let isAdminTeacher = false;
let allCoursesForTeacher = [];
let selectedTeacherCourses = [];

function renderSelectedCourses() {
  const container = document.getElementById("selectedCoursesContainer");
  if (!container) return;

  container.innerHTML = selectedTeacherCourses.map(c => `
    <div class="tag">
      ${escapeHTML(c.code)} - ${escapeHTML(c.name)}
      <span class="tag-close" onclick="removeCourseTag('${c.code}')">&times;</span>
    </div>
  `).join("");
}

function removeCourseTag(code) {
  selectedTeacherCourses = selectedTeacherCourses.filter(c => c.code !== code);
  renderSelectedCourses();
}

function addCourseTag(code, name) {
  selectedTeacherCourses.push({ code, name });
  renderSelectedCourses();

  const input = document.getElementById("courseSearchInput");
  if (input) input.value = "";
  const suggest = document.getElementById("courseSuggestions");
  if (suggest) suggest.style.display = "none";
}

// Required-ness is declared in the HTML (`required`); this adds the format rules.
function validateTeacherForm() {
  const form = document.getElementById("teacherForm");
  let ok = validateRequired(form);

  const emailEl = document.getElementById("email");
  const email = emailEl.value.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setFieldError(emailEl, "Enter a valid email address.");
    ok = false;
  }

  const hourRules = [
    ["max_weekly_hours", 40, "Max weekly hours must be between 1 and 40."],
    ["max_daily_hours", 12, "Max daily hours must be between 1 and 12."],
  ];
  hourRules.forEach(([id, max, text]) => {
    const el = document.getElementById(id);
    const v = el.value.trim();
    if (!v) return;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > max) {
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

async function initTeachersPage() {
  const table = document.getElementById("teacherTable");
  if (!table) return;

  const token = getToken();
  if (!token) { window.location.href = "/login.html"; return; }

  const meRes = await apiFetch(API + "/auth/me", { headers: { "Authorization": "Bearer " + token } });
  if (!meRes.ok) { localStorage.clear(); window.location.href = "/login.html"; return; }
  const me = await meRes.json();
  isAdminTeacher = me.roles.includes("admin");

  const formPanel = document.getElementById("formPanel");
  const accessMsg = document.getElementById("accessMsg");
  const actionCol = document.getElementById("actionCol");

  if (isAdminTeacher) {
    if (formPanel) formPanel.style.display = "block";
    if (accessMsg) accessMsg.textContent = "";
  } else {
    if (formPanel) formPanel.style.display = "none";
    if (actionCol) actionCol.style.display = "none";
    if (accessMsg) accessMsg.textContent = "You have read-only access.";
  }

  try {
    const courseRes = await apiFetch(API + "/courses", { headers: { "Authorization": "Bearer " + token } });
    if (courseRes.ok) allCoursesForTeacher = await courseRes.json();
  } catch (e) { console.error(e); }

  const searchInput = document.getElementById("courseSearchInput");
  const suggestBox = document.getElementById("courseSuggestions");

  if (searchInput && suggestBox) {
    searchInput.addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase().trim();
      if (!q) { suggestBox.style.display = "none"; return; }

      const matches = allCoursesForTeacher.filter(c =>
        !selectedTeacherCourses.some(sc => sc.code === c.course_code) &&
        (c.course_code.toLowerCase().includes(q) || c.course_name.toLowerCase().includes(q))
      );

      if (matches.length === 0) {
        suggestBox.innerHTML = `<div class="suggest-empty">No courses found</div>`;
      } else {
        suggestBox.innerHTML = matches.slice(0, 15).map(c => `
          <div class="suggest-item" onclick="addCourseTag('${c.course_code}', '${c.course_name.replace(/'/g, "\\'")}')">
            <b>${c.course_code}</b> - ${c.course_name}
          </div>
        `).join("");
      }
      suggestBox.style.display = "block";
    });

    searchInput.addEventListener("focus", () => {
      if (searchInput.value.trim() && suggestBox.innerHTML.trim()) suggestBox.style.display = "block";
    });

    document.addEventListener("click", (e) => {
      if (!searchInput.contains(e.target) && !suggestBox.contains(e.target)) {
        suggestBox.style.display = "none";
      }
    });
  }

  const form = document.getElementById("teacherForm");
  if (form) {
    form.addEventListener("input", () => setFormMsg("", true));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setFormMsg("", true);

      if (!validateTeacherForm()) return;

      const subjectsStr = selectedTeacherCourses.map(c => c.code).join(", ");

      const payload = {
        full_name: document.getElementById("full_name").value.trim(),
        email: document.getElementById("email").value.trim(),
        academic_title: document.getElementById("academic_title").value.trim() || null,
        department: document.getElementById("department").value.trim(),
        max_weekly_hours: parseInt(document.getElementById("max_weekly_hours").value.trim(), 10),
        max_daily_hours: parseInt(document.getElementById("max_daily_hours").value.trim(), 10),
        qualified_subjects: subjectsStr || null,
      };

      const url = editingTeacherId ? API + "/teachers/" + editingTeacherId : API + "/teachers";
      const method = editingTeacherId ? "PUT" : "POST";

      try {
        const r = await apiFetch(url, {
          method,
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + getToken() },
          body: JSON.stringify(payload),
        });
        const data = await r.json();

        if (!r.ok) {
          setFormMsg(data.detail || "Failed", false);
          return;
        }

        setFormMsg(editingTeacherId ? "Faculty updated" : "Faculty saved", true);

        editingTeacherId = null;
        selectedTeacherCourses = [];
        renderSelectedCourses();
        document.getElementById("formSubmitBtn").textContent = "Save Faculty";
        document.getElementById("formTitle").textContent = "Add Faculty";
        form.reset();
        clearFormErrors(form);

        loadTeachers();
      } catch (err) {
        setFormMsg("Network error occurred.", false);
      }
    });
  }
  loadTeachers();
}

async function loadTeachers() {
  const tbody = document.getElementById("teacherTable");
  if (!tbody) return;

  const res = await apiFetch(API + "/teachers", { headers: { "Authorization": "Bearer " + getToken() } });
  if (!res.ok) { tbody.innerHTML = `<tr><td colspan="8">Failed to load faculty</td></tr>`; return; }
  const teachers = await res.json();

  if (teachers.length === 0) { tbody.innerHTML = `<tr><td colspan="8" class="empty-row">No faculty yet.</td></tr>`; return; }

  tbody.innerHTML = teachers.map(t => {
    // 把 "CSS 105, MAT 156" 变成多行显示
    let subjectsHtml = "-";
    if (t.qualified_subjects) {
      const codes = t.qualified_subjects.split(",").map(s => s.trim()).filter(Boolean);
      subjectsHtml = codes.map(code => {
        const found = allCoursesForTeacher.find(c => c.course_code === code);
        const name = found ? found.course_name : "Unknown";
        return `<div style="font-size:12px; margin-bottom:2px;"><b>${escapeHTML(code)}</b> - ${escapeHTML(name)}</div>`;
      }).join("");
    }

    return `
      <tr>
        <td><b>${escapeHTML(t.full_name)}</b></td>
        <td>${escapeHTML(t.email)}</td>
        <td>${escapeHTML(t.academic_title || "-")}</td>
        <td><span class="badge">${escapeHTML(t.department)}</span></td>
        <td>${t.max_weekly_hours}</td>
        <td>${t.max_daily_hours}</td>
        <td>${subjectsHtml}</td>
        ${isAdminTeacher ? `
          <td>
            <button class="btn-edit" onclick="editTeacher(${t.id})">Edit</button>
            <button class="btn-del" onclick="deleteTeacher(${t.id})">Delete</button>
          </td>
        ` : `<td></td>`}
      </tr>
    `;
  }).join("");
}

async function editTeacher(id) {
  const res = await apiFetch(API + "/teachers", { headers: { "Authorization": "Bearer " + getToken() } });
  if (!res.ok) return;
  const teachers = await res.json();
  const t = teachers.find(x => x.id === id);
  if (!t) return;

  clearFormErrors(document.getElementById("teacherForm"));
  setFormMsg("", true);

  document.getElementById("full_name").value = t.full_name;
  document.getElementById("email").value = t.email;
  document.getElementById("academic_title").value = t.academic_title || "";
  document.getElementById("department").value = t.department;
  document.getElementById("max_weekly_hours").value = t.max_weekly_hours;
  document.getElementById("max_daily_hours").value = t.max_daily_hours;

  // 回填标签
  selectedTeacherCourses = [];
  if (t.qualified_subjects) {
    const codes = t.qualified_subjects.split(",").map(s => s.trim());
    codes.forEach(code => {
      const found = allCoursesForTeacher.find(c => c.course_code === code);
      if (found) {
        selectedTeacherCourses.push({ code: found.course_code, name: found.course_name });
      } else {
        selectedTeacherCourses.push({ code: code, name: "Legacy Subject" });
      }
    });
  }
  renderSelectedCourses();

  editingTeacherId = id;
  document.getElementById("formTitle").textContent = "Edit Faculty";
  document.getElementById("formSubmitBtn").textContent = "Update Faculty";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteTeacher(id) {
  const ok = await showConfirm("Delete Faculty Profile", "Are you sure you want to delete this faculty profile? This cannot be undone.");
  if (!ok) return;

  const res = await apiFetch(API + "/teachers/" + id, { method: "DELETE", headers: { "Authorization": "Bearer " + getToken() } });
  const data = await res.json();
  if (!res.ok) { showNotice(data.detail || "Delete failed", "error"); return; }
  showNotice("Faculty deleted", "success");
  loadTeachers();
}

function filterTeachers() {
  const el = document.getElementById("teacherFilter");
  if (!el) return;
  const q = el.value.toLowerCase();
  document.querySelectorAll("#teacherTable tr").forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? "" : "none";
  });
}

document.addEventListener("DOMContentLoaded", initTeachersPage);