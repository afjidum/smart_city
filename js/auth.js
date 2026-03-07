/* ====================================
   AUTH PAGE LOGIC - Login / Register
   ==================================== */

document.addEventListener('DOMContentLoaded', () => {
    // Check if already logged in
    checkExistingSession();

    // Create floating particles
    createParticles();

    // Initialize forms
    initLoginForm();
    initRegisterForm();
    initViewSwitching();
});

/**
 * Check existing session — redirect if logged in
 */
async function checkExistingSession() {
    try {
        const data = await api.getSession();
        if (data.logged_in) {
            window.location.href = 'dashboard.html';
        }
    } catch (e) {
        // Not logged in or server not available - stay on auth page silently
        console.log('Session check:', e.message || 'Not logged in');
    }
}

/**
 * Create floating particles for background
 */
function createParticles() {
    const container = document.getElementById('auth-particles');
    if (!container) return;

    const colors = ['var(--primary-400)', 'var(--accent-400)', 'var(--cyan-400)'];

    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDuration = (8 + Math.random() * 12) + 's';
        particle.style.animationDelay = Math.random() * 10 + 's';
        particle.style.width = (2 + Math.random() * 4) + 'px';
        particle.style.height = particle.style.width;
        particle.style.background = colors[Math.floor(Math.random() * colors.length)];
        container.appendChild(particle);
    }
}

/**
 * Login Form
 */
function initLoginForm() {
    const form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const btn = form.querySelector('.auth-btn');
        const msgBox = document.getElementById('login-message');

        if (!email || !password) {
            showAuthMessage(msgBox, 'Please fill in all fields.', 'error');
            return;
        }

        // Loading state
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Logging in...';
        hideAuthMessage(msgBox);

        try {
            const data = await api.login(email, password);
            showAuthMessage(msgBox, '✅ Login successful! Redirecting...', 'success');

            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 800);
        } catch (error) {
            if (error.code === 'UNVERIFIED') {
                showAuthMessage(msgBox, '⏳ ' + error.message, 'warning');
            } else {
                showAuthMessage(msgBox, error.message, 'error');
            }
            btn.disabled = false;
            btn.innerHTML = '🔐 Login';
        }
    });

    // Password toggle
    const toggleBtn = document.getElementById('login-pass-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const input = document.getElementById('login-password');
            if (input.type === 'password') {
                input.type = 'text';
                toggleBtn.textContent = '🙈';
            } else {
                input.type = 'password';
                toggleBtn.textContent = '👁️';
            }
        });
    }
}

/**
 * Register Form
 */
function initRegisterForm() {
    const form = document.getElementById('register-form');
    if (!form) return;

    // Password strength
    const passwordInput = document.getElementById('register-password');
    if (passwordInput) {
        passwordInput.addEventListener('input', (e) => {
            updatePasswordStrength(e.target.value);
        });
    }

    // Password match
    const confirmInput = document.getElementById('register-confirm');
    if (confirmInput) {
        confirmInput.addEventListener('input', () => {
            updatePasswordMatch();
        });
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('register-name').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;
        const confirm = document.getElementById('register-confirm').value;
        const btn = form.querySelector('.auth-btn');
        const msgBox = document.getElementById('register-message');

        // Validations
        if (!name || !email || !password || !confirm) {
            showAuthMessage(msgBox, 'Please fill in all fields.', 'error');
            return;
        }

        if (password.length < 6) {
            showAuthMessage(msgBox, 'Password must be at least 6 characters.', 'error');
            return;
        }

        if (password !== confirm) {
            showAuthMessage(msgBox, 'Passwords do not match.', 'error');
            return;
        }

        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Creating Account...';
        hideAuthMessage(msgBox);

        try {
            const data = await api.register(name, email, password);
            showAuthMessage(msgBox, '🎉 ' + data.message, 'success');

            // Clear form
            form.reset();
            updatePasswordStrength('');

            // Switch to login after delay
            setTimeout(() => {
                showLoginView();
                const loginMsg = document.getElementById('login-message');
                showAuthMessage(loginMsg, '✅ Account created! Please wait for admin verification, then log in.', 'success');
            }, 2000);
        } catch (error) {
            showAuthMessage(msgBox, error.message, 'error');
            btn.disabled = false;
            btn.innerHTML = '🚀 Create Account';
        }
    });

    // Password toggle
    const toggleBtn = document.getElementById('register-pass-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const input = document.getElementById('register-password');
            if (input.type === 'password') {
                input.type = 'text';
                toggleBtn.textContent = '🙈';
            } else {
                input.type = 'password';
                toggleBtn.textContent = '👁️';
            }
        });
    }
}

/**
 * View Switching (Login <-> Register)
 */
function initViewSwitching() {
    const showRegisterBtn = document.getElementById('show-register');
    const showLoginBtn = document.getElementById('show-login');

    if (showRegisterBtn) {
        showRegisterBtn.addEventListener('click', showRegisterView);
    }
    if (showLoginBtn) {
        showLoginBtn.addEventListener('click', showLoginView);
    }
}

function showRegisterView() {
    const loginView = document.getElementById('login-view');
    const registerView = document.getElementById('register-view');

    loginView.classList.add('slide-left');

    setTimeout(() => {
        loginView.classList.add('hidden');
        loginView.classList.remove('slide-left');
        registerView.classList.remove('hidden');
        registerView.classList.add('slide-in-right');

        setTimeout(() => {
            registerView.classList.remove('slide-in-right');
        }, 500);
    }, 400);
}

function showLoginView() {
    const loginView = document.getElementById('login-view');
    const registerView = document.getElementById('register-view');

    registerView.classList.add('slide-right');

    setTimeout(() => {
        registerView.classList.add('hidden');
        registerView.classList.remove('slide-right');
        loginView.classList.remove('hidden');
        loginView.classList.add('slide-in-left');

        setTimeout(() => {
            loginView.classList.remove('slide-in-left');
        }, 500);
    }, 400);
}

/**
 * Password Strength UI
 */
function updatePasswordStrength(password) {
    const bars = document.querySelectorAll('#password-strength .strength-bar');
    const textEl = document.getElementById('strength-text');

    if (!bars.length) return;

    // Reset all bars
    bars.forEach(bar => bar.className = 'strength-bar');

    if (!password) {
        if (textEl) textEl.textContent = '';
        return;
    }

    const strength = checkPasswordStrength(password);

    for (let i = 0; i < strength.level; i++) {
        if (bars[i]) bars[i].classList.add(strength.class);
    }

    if (textEl) textEl.textContent = strength.text;
}

/**
 * Password Match Indicator
 */
function updatePasswordMatch() {
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;
    const indicator = document.getElementById('match-indicator');

    if (!indicator) return;

    if (!confirm) {
        indicator.textContent = '';
        return;
    }

    if (password === confirm) {
        indicator.textContent = '✓';
        indicator.style.color = 'var(--accent-400)';
    } else {
        indicator.textContent = '✗';
        indicator.style.color = 'var(--red-400)';
    }
}

/**
 * Auth message helpers
 */
function showAuthMessage(container, msg, type) {
    if (!container) return;
    container.className = `auth-message auth-message-${type}`;
    container.textContent = msg;
    container.classList.remove('hidden');
}

function hideAuthMessage(container) {
    if (!container) return;
    container.classList.add('hidden');
}
