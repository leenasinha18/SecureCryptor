const API_BASE = "http://127.0.0.1:5000/api/auth";

// --- 1. THEME MANAGEMENT ---
function initTheme() {
  const storedTheme = localStorage.getItem("theme") || "dark";
  document.body.setAttribute("data-theme", storedTheme);

  const btn = document.getElementById("themeToggle");
  if (btn) {
    const icon = btn.querySelector("i");
    if (storedTheme === "dark") {
      document.body.classList.add("dark-mode");
      if (icon) icon.className = "fas fa-sun";
    } else {
      document.body.classList.remove("dark-mode");
      if (icon) icon.className = "fas fa-moon";
    }
  }
}

function toggleTheme() {
  const current = localStorage.getItem("theme") || "dark";
  const newTheme = current === "dark" ? "light" : "dark";
  localStorage.setItem("theme", newTheme);
  initTheme();
}

// --- 2. AUTH UI LOGIC (Card Flip) ---
function initAuthUI() {
  const flipCard = document.getElementById("flipCard");
  const btnSignupTop = document.getElementById("flipToSignupTop");
  const btnLoginTop = document.getElementById("flipToLoginTop");

  // Bottom link handling
  const toSignup = document.getElementById("toSignup");
  const toLogin = document.getElementById("toLogin");

  // Flip to Signup
  if (btnSignupTop && flipCard) {
    btnSignupTop.addEventListener("click", (e) => {
      e.preventDefault();
      flipCard.classList.add("flipped");
    });
  }
  if (toSignup && flipCard) {
    toSignup.addEventListener("click", (e) => {
      e.preventDefault();
      flipCard.classList.add("flipped");
    });
  }

  // Flip to Login
  if (btnLoginTop && flipCard) {
    btnLoginTop.addEventListener("click", (e) => {
      e.preventDefault();
      flipCard.classList.remove("flipped");
    });
  }
  if (toLogin && flipCard) {
    toLogin.addEventListener("click", (e) => {
      e.preventDefault();
      flipCard.classList.remove("flipped");
    });
  }

  // Navbar Auth Check
  const token = localStorage.getItem("token");
  const authLinks = document.querySelectorAll(".auth-link");
  if (token && authLinks.length > 0) {
    authLinks.forEach((link) => {
      link.innerHTML =
        '<a class="nav-link btn btn-outline-primary ms-3" href="encrypt.html">Dashboard</a>';
    });
  }
}

// --- 3. SIGNUP SUBMISSION Auto Login) ---
async function submitSignup(event) {
  if (event) event.preventDefault();

  const name = document.getElementById("signupName").value;
  const email = document.getElementById("signupEmail").value;
  const password = document.getElementById("signupPass").value;
  const msgDiv = document.getElementById("signupMessage");

  if (!email.endsWith("@gmail.com")) {
    msgDiv.className = "text-danger mt-2";
    msgDiv.innerText = "Security Rule: Only @gmail.com addresses allowed.";
    return;
  }

  msgDiv.innerText = "Creating account...";

  try {
    const res = await fetch(`${API_BASE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: name, email, password }),
    });

    const data = await res.json();

    if (res.ok) {
      //  Auto-Login logic
      msgDiv.className = "text-success mt-2";
      msgDiv.innerText = "Success! Redirecting...";

      // Save Token
      if (data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("username", data.username);
        localStorage.setItem("role", data.role);

        // Redirect immediately
        setTimeout(() => {
          // Admin redirect check
          if (data.role === "admin") window.location.href = "admin.html";
          else window.location.href = "encrypt.html";
        }, 1000);
      }
    } else {
      msgDiv.className = "text-danger mt-2";
      msgDiv.innerText = data.message || "Signup failed.";
    }
  } catch (err) {
    console.error(err);
    msgDiv.innerText = "Server Error.";
  }
}

// --- 4. LOGIN SUBMISSION With OTP ---
async function submitLogin(event) {
  if (event) event.preventDefault();

  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPass")
    ? document.getElementById("loginPass").value
    : null;
  const otpInput = document.getElementById("loginOtp");
  const msgDiv = document.getElementById("loginMessage");
  const loginBtn = document.getElementById("loginBtn");

  const otpGroup = document.getElementById("otpGroup");
  const isOtpStep = otpGroup && !otpGroup.classList.contains("d-none");

  if (!email) {
    msgDiv.innerText = "Please enter your email.";
    return;
  }

  // STEP 2: VERIFY OTP
  if (isOtpStep) {
    const otp = otpInput.value;
    if (!otp) {
      msgDiv.innerText = "Please enter the OTP.";
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/login-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("username", data.username);
        localStorage.setItem("role", data.role);

        msgDiv.className = "text-success mt-2";
        msgDiv.innerText = "Login Successful! Redirecting...";

        setTimeout(() => {
          if (data.role === "admin") window.location.href = "admin.html";
          else window.location.href = "encrypt.html";
        }, 1000);
      } else {
        msgDiv.className = "text-danger mt-2";
        msgDiv.innerText = data.message || "Invalid OTP.";
      }
    } catch (e) {
      msgDiv.innerText = "Error verifying OTP.";
    }
    return;
  }

  // STEP 1: SEND CREDENTIALS
  try {
    const res = await fetch(`${API_BASE}/login-init`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (res.ok && data.step === "otp_required") {
      msgDiv.className = "text-warning mt-2";
      msgDiv.innerText = "Credentials valid. OTP sent to email!";

      document.getElementById("passGroup").classList.add("d-none");
      document.getElementById("otpGroup").classList.remove("d-none");
      loginBtn.innerText = "Verify OTP";
    } else {
      msgDiv.className = "text-danger mt-2";
      msgDiv.innerText = data.message || "Login failed.";
    }
  } catch (err) {
    console.error(err);
    msgDiv.innerText = "Server Connection Error.";
  }
}

// 5. LOGOUT
function logout() {
  localStorage.clear();
  window.location.href = "login.html";
}

// 6. INITIALIZATION
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initAuthUI();

  const themeBtn = document.getElementById("themeToggle");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  const loginForm = document.getElementById("loginForm");
  if (loginForm) loginForm.addEventListener("submit", submitLogin);

  const signupForm = document.getElementById("signupForm");
  if (signupForm) signupForm.addEventListener("submit", submitSignup);
});
