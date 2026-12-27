// ==========================================
// KONFIGURASI GLOBAL API FLIPPLAY
// ==========================================
const API_CONFIG = {
    BASE_URL: 'http://127.0.0.1:8000/api',
    ENDPOINTS: {
        LOGIN: '/auth/login',
        REGISTER: '/auth/register',
        LOGOUT: '/auth/logout',
        ME: '/auth/me'
    }
};

// Fungsi Global Logout (Bisa dipanggil dari index.html maupun studio.html)
async function logoutFlipPlay() {
    const token = localStorage.getItem('flipplay_token');
    if (token) {
        try {
            await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.LOGOUT}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });
        } catch (err) {
            console.warn('Gagal menghubungi endpoint logout, membersihkan sesi lokal...', err);
        }
    }
    localStorage.removeItem('flipplay_token');
    localStorage.removeItem('flipplay_user');
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const authAlert = document.getElementById('auth-alert');

    if (!loginForm || !registerForm) return;

    function switchTab(mode) {
        hideAlert();
        if (mode === 'login') {
            tabLogin.style.backgroundColor = '#dc2626';
            tabLogin.classList.add('text-white');
            tabLogin.classList.remove('text-gray-400');

            tabRegister.style.backgroundColor = 'transparent';
            tabRegister.classList.remove('text-white');
            tabRegister.classList.add('text-gray-400');

            loginForm.classList.remove('hidden');
            loginForm.classList.add('flex');
            registerForm.classList.add('hidden');
            registerForm.classList.remove('flex');
        } else {
            tabRegister.style.backgroundColor = '#dc2626';
            tabRegister.classList.add('text-white');
            tabRegister.classList.remove('text-gray-400');

            tabLogin.style.backgroundColor = 'transparent';
            tabLogin.classList.remove('text-white');
            tabLogin.classList.add('text-gray-400');

            registerForm.classList.remove('hidden');
            registerForm.classList.add('flex');
            loginForm.classList.add('hidden');
            loginForm.classList.remove('flex');
        }
    }

    tabLogin.addEventListener('click', () => switchTab('login'));
    tabRegister.addEventListener('click', () => switchTab('register'));

    // Login -> POST /api/auth/login
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const submitBtn = document.getElementById('btn-login-submit');

        setButtonLoading(submitBtn, true, 'Memproses...');

        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.LOGIN}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Email atau kata sandi salah.');

            localStorage.setItem('flipplay_token', result.token);
            localStorage.setItem('flipplay_user', JSON.stringify(result.user));

            showAlert(`Login berhasil sebagai ${result.user.role}! Mengalihkan...`, 'success');
            setTimeout(() => {
                window.location.href = result.user.role === 'creator' ? 'studio.html' : 'index.html';
            }, 900);
        } catch (error) {
            showAlert(error.message, 'error');
        } finally {
            setButtonLoading(submitBtn, false, 'Masuk Sekarang');
        }
    });

    // Register -> POST /api/auth/register
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        const username = document.getElementById('reg-username').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-password').value;
        const confirmPassword = document.getElementById('reg-confirm-password').value;
        const submitBtn = document.getElementById('btn-register-submit');

        if (password !== confirmPassword) {
            showAlert('Konfirmasi kata sandi tidak cocok!', 'error');
            return;
        }

        setButtonLoading(submitBtn, true, 'Mendaftarkan...');

        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.REGISTER}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ username, email, password })
            });

            const result = await response.json();
            if (!response.ok) {
                const firstError = result.errors ? Object.values(result.errors)[0][0] : result.message;
                throw new Error(firstError || 'Gagal mendaftarkan akun.');
            }

            showAlert('Pendaftaran berhasil! Silakan masuk dengan akun baru Anda.', 'success');
            registerForm.reset();
            setTimeout(() => {
                switchTab('login');
                document.getElementById('login-email').value = email;
            }, 1200);
        } catch (error) {
            showAlert(error.message, 'error');
        } finally {
            setButtonLoading(submitBtn, false, 'Daftar Akun');
        }
    });

    function showAlert(message, type = 'error') {
        authAlert.textContent = message;
        authAlert.classList.remove('hidden');
        if (type === 'success') {
            authAlert.style.backgroundColor = 'rgba(20, 83, 45, 0.4)';
            authAlert.style.borderColor = '#22c55e';
            authAlert.style.color = '#86efac';
        } else {
            authAlert.style.backgroundColor = 'rgba(127, 29, 29, 0.4)';
            authAlert.style.borderColor = '#ef4444';
            authAlert.style.color = '#fca5a5';
        }
    }

    function hideAlert() {
        authAlert.classList.add('hidden');
    }

    function setButtonLoading(button, isLoading, text) {
        button.disabled = isLoading;
        button.innerHTML = isLoading
            ? `<span class="w-4 h-4 border-2 border-gray-300 border-t-white rounded-full animate-spin"></span><span>${text}</span>`
            : `<span>${text}</span>`;
    }
});