// static/js/core/sidebar.js

const savedTheme = localStorage.getItem("theme") || "light";
document.documentElement.setAttribute("data-theme", savedTheme);

if (!document.getElementById("material-icons-link")) {
    const link = document.createElement("link");
    link.id = "material-icons-link";
    link.href = "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200";
    link.rel = "stylesheet";
    document.head.appendChild(link);
}

const SIDEBAR_ITEMS = [
  { href: "/dashboard.html",        label: "Dashboard",             icon: "dashboard",       roles: ["admin", "teacher", "student"], sprint: 1 },
  { href: "/schedule.html",         label: "My Timetable",          icon: "calendar_month",  roles: ["teacher", "student"],          sprint: 4 },
  {
    id: "managing-group", label: "Management", icon: "hub", roles: ["admin"], sprint: 1, isGroup: true,
    children: [
      { href: "/semesters.html",        label: "Manage Semesters" },
      { href: "/programs.html",         label: "Manage Programs" },
      { href: "/courses.html",          label: "Manage Curriculum" },
      { href: "/student-groups.html",   label: "Manage Student Groups" },
      { href: "/teachers.html",         label: "Manage Faculty" },
      { href: "/rooms.html",            label: "Manage Rooms" },
      { href: "/time-slots.html",       label: "Manage Time Slots" },
    ]
  },
  { href: "/availability.html",     label: "Teacher Availability",  icon: "schedule",        roles: ["admin", "teacher"],            sprint: 1 },
  { href: "/constraints.html",      label: "Hard Constraints",      icon: "rule_settings",   roles: ["admin"],                       sprint: 2 },
  { href: "/soft-constraints.html", label: "Soft Constraints",      icon: "tune",            roles: ["admin"],                       sprint: 2 },
  { href: "/validation.html",       label: "Prepare Data",          icon: "checklist",       roles: ["admin"],                       sprint: 3 },
  { href: "/generator.html",        label: "AI Generator",          icon: "smart_toy",       roles: ["admin"],                       sprint: 3 },
  { href: "/schedule.html",         label: "Schedule Grid",         icon: "table_chart",     roles: ["admin"],                       sprint: 3 },
  { href: "/vacancy.html",          label: "Room Vacancy",          icon: "meeting_room",    roles: ["admin", "teacher", "student"], sprint: 6 },
  { href: "/audit.html",            label: "Audit Log",             icon: "format_list_bulleted", roles: ["admin"],                   sprint: 6 },
];

const CURRENT_SPRINT = 6;

const SIDEBAR_CSS = `
  .app-layout { display: flex; min-height: 100vh; background-color: #f8f9ff; }

  /* ★ 核心修复：强制覆盖旧页面的样式，让内容区完美铺满右侧 */
  .main-content, main {
    flex: 1;
    padding: 24px;
    width: 100%;
    max-width: 100% !important; /* 取消旧页面可能残留的最大宽度限制 */
    margin-left: 0 !important;  /* 强制消除旧页面的左边距 */
    transition: padding 0.3s;
    box-sizing: border-box;
  }

  .sidebar {
    width: 260px; background: #f8f9ff; color: #0b1c30;
    padding: 20px 12px; flex-shrink: 0;
    position: sticky; top: 0; height: 100vh; overflow-y: auto;
    display: flex; flex-direction: column; border-right: 1px solid #e5eeff;
    font-family: 'Inter', sans-serif; z-index: 100; transition: transform 0.3s ease-in-out;
  }
  .sidebar::-webkit-scrollbar { width: 6px; }
  .sidebar::-webkit-scrollbar-thumb { background: transparent; border-radius: 999px; }
  .sidebar:hover::-webkit-scrollbar-thumb { background: #c6d4ee; }
  .sidebar .brand { padding: 0 12px 20px; border-bottom: 1px solid #e5eeff; margin-bottom: 20px; display: flex; flex-direction: column; gap: 4px; }
  .sidebar .brand h1 { margin: 0; font-size: 18px; font-weight: 700; color: #0b1c30; font-family: 'Plus Jakarta Sans', sans-serif; letter-spacing: -0.02em; }
  .sidebar .brand span { font-size: 10px; color: #76777d; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
  .sidebar .nav-links { flex: 1; display: flex; flex-direction: column; gap: 4px; }

  .sidebar button {
    display: flex; align-items: center; gap: 12px; width: 100%; text-align: left;
    padding: 10px 16px; background: transparent; color: #45464d;
    border: none; font-size: 14px; font-weight: 500; border-radius: 16px;
    cursor: pointer; transition: all 0.15s; font-family: 'Inter', sans-serif;
  }
  .sidebar button:hover { background: #e5eeff; color: #0b1c30; }
  .sidebar button.active { background: #2563eb; color: #ffffff; font-weight: 600; box-shadow: 0 2px 4px rgba(37, 99, 235, 0.2); }

  .sidebar .sub-menu { display: none; flex-direction: column; gap: 2px; margin-left: 20px; margin-top: 4px; border-left: 2px solid #e5eeff; padding-left: 12px; }
  .sidebar .sub-menu button { padding: 8px 12px; font-size: 13px; border-radius: 12px; color: #76777d; }
  .sidebar .sub-menu button:hover { color: #0b1c30; background: #e5eeff; }
  .sidebar .sub-menu button.active { background: #eff4ff; color: #2563eb; font-weight: 600; }

  .sidebar button.group-toggle .arrow { margin-left: auto; transition: transform 0.2s; font-size: 16px; }
  .sidebar button.group-toggle.expanded .arrow { transform: rotate(90deg); }
  .sidebar .theme-toggle { margin-top: auto; padding-top: 16px; border-top: 1px solid #e5eeff; }
  .sidebar .theme-toggle button { border: 1px solid #e5eeff; background: #ffffff; }
  .sidebar .theme-toggle button:hover { background: #e5eeff; }

  /* ★ 新增：小红点/灰点样式 */
  .notification-dot {
      width: 8px; height: 8px; background: #ef4444; border-radius: 50%;
      margin-left: auto; display: none; /* 默认隐藏 */
  }
  .sidebar button { justify-content: space-between; }
  .sidebar button > div { display: flex; align-items: center; gap: 12px; }

  /* 移动端样式 */
  .mobile-header { display: none; position: fixed; top: 0; left: 0; right: 0; height: 60px; background: #f8f9ff; border-bottom: 1px solid #e5eeff; z-index: 90; padding: 0 16px; align-items: center; justify-content: space-between; }
  .hamburger-btn { background: transparent; border: none; cursor: pointer; color: #0b1c30; display: flex; align-items: center; justify-content: center; padding: 8px; border-radius: 8px; }
  .hamburger-btn:hover { background: #e5eeff; }
  .hamburger-btn .material-symbols-outlined { font-size: 28px; }
  .mobile-header .logo-text { font-weight: 700; font-family: 'Plus Jakarta Sans', sans-serif; color: #0b1c30; font-size: 16px;}
  .sidebar-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 95; opacity: 0; transition: opacity 0.3s; }
  .sidebar-overlay.active { display: block; opacity: 1; }

  @media (max-width: 768px) {
    .app-layout { flex-direction: column; }
    .mobile-header { display: flex; }
    .sidebar { position: fixed; top: 60px; left: 0; bottom: 0; height: calc(100vh - 60px); transform: translateX(-100%); box-shadow: 4px 0 12px rgba(0,0,0,0.1); border-right: none; }
    .sidebar.open { transform: translateX(0); }
    /* 移动端调整 padding 为 Header 留出空间 */
    .main-content, main { padding: 80px 16px 16px 16px !important; }
  }

  /* Dark mode */
  [data-theme="dark"] .app-layout { background-color: #0a1228; }
  [data-theme="dark"] .sidebar { background: #0b1528; color: #f1f5f9; border-right-color: #1e2c4f; }
  [data-theme="dark"] .sidebar .brand { border-bottom-color: #1e2c4f; }
  [data-theme="dark"] .sidebar .brand h1 { color: #ffffff; }
  [data-theme="dark"] .sidebar .brand span { color: #94a3b8; }
  [data-theme="dark"] .sidebar button { color: #cbd5e1; }
  [data-theme="dark"] .sidebar button:hover { background: rgba(255, 255, 255, 0.08); color: #ffffff; }
  [data-theme="dark"] .sidebar button.active { background: #2563eb; color: #ffffff; }
  [data-theme="dark"] .sidebar .sub-menu { border-left-color: #1e2c4f; }
  [data-theme="dark"] .sidebar .sub-menu button { color: #94a3b8; }
  [data-theme="dark"] .sidebar .sub-menu button:hover { background: rgba(255, 255, 255, 0.08); color: #ffffff; }
  [data-theme="dark"] .sidebar .sub-menu button.active { background: #14203d; color: #60a5fa; }
  [data-theme="dark"] .sidebar .theme-toggle { border-top-color: #1e2c4f; }
  [data-theme="dark"] .sidebar .theme-toggle button { background: #14203d; border-color: #233358; color: #f1f5f9; }
  [data-theme="dark"] .sidebar .theme-toggle button:hover { background: #1b2a4e; }
  [data-theme="dark"] .mobile-header { background: #0b1528; border-bottom-color: #1e2c4f; }
  [data-theme="dark"] .hamburger-btn { color: #f1f5f9; }
  [data-theme="dark"] .mobile-header .logo-text { color: #ffffff; }
`;

function toggleGroup(groupId) {
    const group = document.getElementById(groupId);
    const btn = document.getElementById(groupId + "-btn");
    if (!group || !btn) return;
    const isHidden = group.style.display === "none" || group.style.display === "";
    group.style.display = isHidden ? "flex" : "none";
    if (isHidden) btn.classList.add("expanded"); else btn.classList.remove("expanded");
}

function toggleMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && overlay) { sidebar.classList.toggle('open'); overlay.classList.toggle('active'); }
}

function closeMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && overlay) { sidebar.classList.remove('open'); overlay.classList.remove('active'); }
}

function updateThemeButton() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const icon = document.getElementById("theme-toggle-icon");
  const label = document.getElementById("theme-toggle-label");
  if (icon) icon.textContent = isDark ? "light_mode" : "dark_mode";
  if (label) label.textContent = isDark ? "Light Mode" : "Dark Mode";
}

function toggleTheme() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = isDark ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
  updateThemeButton();
}


async function checkPendingRequests() {
    try {
        const res = await apiFetch(API + "/rooms/booking-requests", { headers: { "Authorization": "Bearer " + getToken() } });
        if (res.ok) {
            const reqs = await res.json();
            if (reqs.length > 0) {
                const vacDot = document.getElementById('dot-vacancy');
                if (vacDot) vacDot.style.display = 'block';
            }
        }
    } catch (e) { console.error("Failed to check requests", e); }
}

function renderSidebar() {
  const mount = document.getElementById("sidebar-mount");
  if (!mount) return;

  if (!document.getElementById("sidebar-style")) {
    const style = document.createElement("style");
    style.id = "sidebar-style";
    style.textContent = SIDEBAR_CSS;
    document.head.appendChild(style);
  }

  const user = getUser();
  const userRoles = (user && user.roles) ? user.roles : [];

  const hasRole = (item) => {
    if (!item.roles) return true;
    return item.roles.some(r => userRoles.includes(r));
  };

  const visibleItems = SIDEBAR_ITEMS.filter(item =>
    hasRole(item) && (item.sprint || 1) <= CURRENT_SPRINT
  );

  const current = window.location.pathname;

  const navHTML = visibleItems.map(item => {
    if (item.isGroup) {
        const isChildActive = item.children.some(c => c.href === current);
        const expandedClass = isChildActive ? "expanded" : "";
        const displayStyle = isChildActive ? "flex" : "none";

        const childrenHTML = item.children.map(c => {
            const activeCls = current === c.href ? "active" : "";
            return `<button class="${activeCls}" onclick="window.location.href='${c.href}'">${c.label}</button>`;
        }).join("");

        return `
            <div>
                <button class="group-toggle ${expandedClass}" id="${item.id}-btn" onclick="toggleGroup('${item.id}')">
                    <span class="material-symbols-outlined text-lg">${item.icon}</span>
                    ${item.label}
                    <span class="arrow material-symbols-outlined">chevron_right</span>
                </button>
                <div class="sub-menu" id="${item.id}" style="display: ${displayStyle};">
                    ${childrenHTML}
                </div>
            </div>
        `;
    } else {
        const isActive = current === item.href;

        // ★ 如果是 Dashboard 或 Room Vacancy，且在管理员视角下，加一个隐藏的红点
        const showDot = (item.href === "/dashboard.html" || item.href === "/vacancy.html") && userRoles.includes("admin");
        const dotId = item.href === "/dashboard.html" ? "dot-dashboard" : "dot-vacancy";
        const dotHTML = showDot ? `<span class="notification-dot" id="${dotId}"></span>` : '';

        return `<button class="${isActive ? "active" : ""}" onclick="window.location.href='${item.href}'">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <span class="material-symbols-outlined text-lg ${isActive ? 'text-white' : 'text-gray-500'}">${item.icon}</span>
                        ${item.label}
                    </div>
                    ${dotHTML}
                </button>`;
    }
  }).join("");

  mount.outerHTML = `
    <div class="mobile-header">
        <button class="hamburger-btn" onclick="toggleMobileSidebar()">
            <span class="material-symbols-outlined">menu</span>
        </button>
        <span class="logo-text">UniSchedule AI</span>
        <div style="width: 40px;"></div>
    </div>
    <div class="sidebar-overlay" id="sidebar-overlay" onclick="closeMobileSidebar()"></div>
    <aside class="sidebar">
      <div class="brand">
        <h1>UniSchedule AI</h1>
        <span>Institutional Timetable Suite</span>
      </div>
      <div class="nav-links">
        ${navHTML}
      </div>
      <div class="theme-toggle">
        <button type="button" onclick="toggleTheme()">
          <span class="material-symbols-outlined text-lg" id="theme-toggle-icon">dark_mode</span>
          <span id="theme-toggle-label">Dark Mode</span>
        </button>
      </div>
    </aside>
  `;

  updateThemeButton();

  // 渲染完成后，如果是 admin，去查一下有没有未处理的请求
  if (userRoles.includes("admin")) {
      checkPendingRequests();
  }
}

document.addEventListener("DOMContentLoaded", renderSidebar);