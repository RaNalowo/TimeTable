// static/js/core/login.js
// Login page.

function initLoginPage() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const identifierEl = document.getElementById("identifier");
  const passwordEl = document.getElementById("password");
  const errorEl = document.getElementById("error");

  [identifierEl, passwordEl].forEach(el =>
    el.addEventListener("input", () => { errorEl.textContent = ""; })
  );

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    clearFormErrors(form);
    errorEl.textContent = "";

    const identifier = identifierEl.value.trim();
    const password = passwordEl.value;

    let hasError = false;

    if (!identifier) {
      setFieldError(identifierEl, "Please enter your email, Student ID or Employee ID.");
      hasError = true;
    }

    if (!password) {
      setFieldError(passwordEl, "Please enter your password.");
      hasError = true;
    } else if (password.length < 6) {
      setFieldError(passwordEl, "Password must be at least 6 characters.");
      hasError = true;
    }

    if (hasError) return;

    try {
      const res = await apiFetch(API + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        errorEl.textContent = data.detail || "Invalid email or password";
        return;
      }

      saveToken(data.access_token, data.user);
      window.location.href = "/dashboard.html";
    } catch (e) {
      errorEl.textContent = "Network error. Please try again.";
    }
  });
}

document.addEventListener("DOMContentLoaded", initLoginPage);