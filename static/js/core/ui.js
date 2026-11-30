// static/js/core/ui.js
// Core: shared UI helpers (confirm dialog, notice bar, unified field validation, manage tabs).
// Plain script (no modules): functions stay global because the HTML uses inline onclick="..." handlers.

// ============================================================
// Unified field validation
// Usage in any page:
//   1. Put the `required` attribute on every input/select that must be filled.
//   2. On submit:  if (!validateRequired("myFormId")) return;
// Every EMPTY, VISIBLE, required field gets the same red border + message.
// Optional fields (no `required`) and hidden fields are never flagged.
// ============================================================
function _fieldEl(target) {
  return typeof target === "string" ? document.getElementById(target) : target;
}

// The element that gets the red border (a wrapper like .field / .input-group, else the input itself)
function _fieldBox(el) {
  return el.closest(".input-group, .field") || el;
}

function _fieldMsgEl(el, create) {
  let msg = el.id ? document.getElementById(el.id + "Msg") : null;
  if (msg || !create) return msg;
  msg = document.createElement("div");
  msg.className = "field-msg";
  if (el.id) msg.id = el.id + "Msg";
  _fieldBox(el).insertAdjacentElement("afterend", msg);
  return msg;
}

function setFieldError(target, message = "This field is required.") {
  const el = _fieldEl(target);
  if (!el) return;
  _fieldBox(el).classList.add("field-error");
  const msg = _fieldMsgEl(el, true);
  if (msg) msg.textContent = message;
}

function clearFieldError(target) {
  const el = _fieldEl(target);
  if (!el) return;
  _fieldBox(el).classList.remove("field-error");
  const msg = _fieldMsgEl(el, false);
  if (msg) msg.textContent = "";
}

function clearFormErrors(root) {
  const scope = _fieldEl(root);
  if (!scope) return;
  scope.querySelectorAll(".field-error").forEach(n => n.classList.remove("field-error"));
  scope.querySelectorAll(".field-msg").forEach(n => { n.textContent = ""; });
}

// Returns true when every visible required field is filled.
function validateRequired(root) {
  const scope = _fieldEl(root);
  if (!scope) return true;
  let firstBad = null;
  scope.querySelectorAll("[required]").forEach(el => {
    const hidden = el.disabled || el.getClientRects().length === 0;
    if (hidden) { clearFieldError(el); return; }
    const empty = el.type === "checkbox" ? !el.checked : String(el.value ?? "").trim() === "";
    if (empty) {
      setFieldError(el, el.dataset.requiredMsg || "This field is required.");
      if (!firstBad) firstBad = el;
    } else {
      clearFieldError(el);
    }
  });
  if (firstBad) firstBad.focus();
  return !firstBad;
}

// Clear a field's error as soon as the user types or picks something.
function _autoClearError(e) {
  const t = e.target;
  if (!t || !t.closest) return;
  if (_fieldBox(t).classList.contains("field-error")) clearFieldError(t);
}
document.addEventListener("input", _autoClearError);
document.addEventListener("change", _autoClearError);

// Flash a field red for 2 seconds (kept for existing pages).
function highlightField(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const box = _fieldBox(el);
  box.classList.add("field-error");
  setTimeout(() => box.classList.remove("field-error"), 2000);
}

// ============================================================
// Notice bar + confirm dialog (created on demand)
// ============================================================
function ensureGlobalUi() {
  if (!document.getElementById("pageNotice")) {
    const notice = document.createElement("div");
    notice.id = "pageNotice";
    notice.className = "page-notice info";
    notice.style.display = "none";
    document.body.appendChild(notice);
  }
  if (!document.getElementById("confirmModal")) {
    const modal = document.createElement("div");
    modal.id = "confirmModal";
    modal.className = "modal-backdrop";
    modal.style.display = "none";
    modal.innerHTML = `
      <div class="modal-box modal-sm">
        <h3 id="confirmTitle">Confirm</h3>
        <p id="confirmText"></p>
        <div class="modal-actions">
          <button type="button" class="btn btn-soft" onclick="closeConfirm(false)">Cancel</button>
          <button type="button" id="confirmBtn" class="btn btn-danger" onclick="closeConfirm(true)">Delete</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }
}

let confirmResolver = null;

function showConfirm(title, text, confirmLabel = "Delete") {
  ensureGlobalUi();
  return new Promise((resolve) => {
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmText").textContent = text;
    const btn = document.getElementById("confirmBtn");
    btn.textContent = confirmLabel;
    btn.className = confirmLabel === "Delete" ? "btn btn-danger" : "btn";
    document.getElementById("confirmModal").style.display = "flex";
    confirmResolver = resolve;
  });
}

function closeConfirm(result) {
  document.getElementById("confirmModal").style.display = "none";
  if (confirmResolver) {
    confirmResolver(result);
    confirmResolver = null;
  }
}

function showNotice(message, type = "info") {
  ensureGlobalUi();
  const el = document.getElementById("pageNotice");
  if (!el) return;
  el.textContent = message;
  el.className = "page-notice " + (["info", "success", "error"].includes(type) ? type : "info");
  el.style.display = "block";
  clearTimeout(el._timer);
  el._timer = setTimeout(() => { el.style.display = "none"; }, 3000);
}

// ============================================================
// Manage pages: top tabs (same order as the sidebar Management menu)
// ============================================================
function injectManageTabs() {
  const main = document.querySelector("main");
  const header = main ? main.querySelector("header") : null;
  if (!main || !header) return;

  const tabs = [
    { href: "/semesters.html",      label: "Semesters" },
    { href: "/programs.html",       label: "Programs" },
    { href: "/courses.html",        label: "Curriculum" },
    { href: "/student-groups.html", label: "Groups" },
    { href: "/teachers.html",       label: "Faculty" },
    { href: "/rooms.html",          label: "Rooms" },
    { href: "/time-slots.html",     label: "Time Slots" },
  ];
  const currentPath = window.location.pathname;
  if (!tabs.some(t => t.href === currentPath)) return;

  const html = `<nav class="tabs">` + tabs.map(t =>
    `<a class="tab ${currentPath === t.href ? "active" : ""}" href="${t.href}">${t.label}</a>`
  ).join("") + `</nav>`;

  header.insertAdjacentHTML("afterend", html);
}

document.addEventListener("DOMContentLoaded", injectManageTabs);