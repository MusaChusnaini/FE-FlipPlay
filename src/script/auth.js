document.addEventListener('DOMContentLoaded', () => {
const API_CONFIG = {
    BASE_URL: 'http://127.0.0.1:8000/api',
    ENDPOINTS: {
        LOGIN: '/auth/login',
        REGISTER: '/auth/register'
    }
};

    // Elemen DOM
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const authAlert = document.getElementById('auth-alert');

    // ==========================================
    // 1. LOGIKA PERPINDAHAN TAB (LOGIN / REGISTER)
    // ==========================================
    function switchTab(mode) {
        hideAlert();
        if (mode === 'login') {
            tabLogin.classList.add('bg-[var(--color-primary)]', 'text-white');
            tabLogin.classList.remove('text-gray-400');

            tabRegister.classList.remove('bg-[var(--color-primary)]', 'text-white');
            tabRegister.classList.add('text-gray-400');

            loginForm.classList.remove('hidden');
            loginForm.classList.add('flex');
            registerForm.classList.add('hidden');
            registerForm.classList.remove('flex');
        } else {
            tabRegister.classList.add('bg-[var(--color-primary)]', 'text-white');
            tabRegister.classList.remove('text-gray-400');

            tabLogin.classList.remove('bg-[var(--color-primary)]', 'text-white');
            tabLogin.classList.add('text-gray-400');

            registerForm.classList.remove('hidden');
            registerForm.classList.add('flex');
            loginForm.classList.add('hidden');
            loginForm.classList.remove('flex');
        }
    }

    tabLogin.addEventListener('click', () => switchTab('login'));
    tabRegister.addEventListener('click', () => switchTab('register'));

    // ==========================================
    // 2. FUNGSI SERVICE API UNTUK BACKEND
    // ==========================================

    /**
     * Mengirim kredensial Login ke Backend
     * @param {Object} credentials - { email, password }
     */
    async function loginUserToBackend(credentials) {
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.LOGIN}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(credentials)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Email atau kata sandi salah.');
        }

        return data; // Ekspektasi return dari backend: { token: "...", user: { id, username, email } }
    }

    /**
     * Mengirim data pendaftaran user baru ke Backend
     * @param {Object} userData - { username, email, password }
     */
    async function registerUserToBackend(userData) {
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.REGISTER}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Gagal mendaftarkan akun. Silakan coba lagi.');
        }

        return data;
    }

    // ==========================================
    // 3. EVENT HANDLER SUBMIT FORM
    // ==========================================

    // Handler Form Login
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const submitBtn = document.getElementById('btn-login-submit');

        setButtonLoading(submitBtn, true, 'Memproses...');

        try {
            // Panggil fungsi koneksi backend
            const result = await loginUserToBackend({ email, password });

            // Simpan token & data user ke localStorage untuk sesi login
            if (result.token) {
                localStorage.setItem('flipplay_token', result.token);
            }
            if (result.user) {
                localStorage.setItem('flipplay_user', JSON.stringify(result.user));
            }

            showAlert('Login berhasil! Mengalihkan ke beranda...', 'success');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);

        } catch (error) {
            showAlert(error.message, 'error');
        } finally {
            setButtonLoading(submitBtn, false, 'Masuk Sekarang');
        }
    });

    // Handler Form Register
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        const username = document.getElementById('reg-username').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-password').value;
        const confirmPassword = document.getElementById('reg-confirm-password').value;
        const submitBtn = document.getElementById('btn-register-submit');

        // Validasi kecocokan password di sisi client
        if (password !== confirmPassword) {
            showAlert('Konfirmasi kata sandi tidak cocok!', 'error');
            return;
        }

        setButtonLoading(submitBtn, true, 'Mendaftarkan...');

        try {
            // Panggil fungsi koneksi backend
            await registerUserToBackend({ username, email, password });

            showAlert('Pendaftaran berhasil! Silakan masuk dengan akun baru Anda.', 'success');
            registerForm.reset();

            // Otomatis arahkan ke tab Login setelah 1.5 detik
            setTimeout(() => {
                switchTab('login');
                document.getElementById('login-email').value = email;
            }, 1500);

        } catch (error) {
            showAlert(error.message, 'error');
        } finally {
            setButtonLoading(submitBtn, false, 'Daftar Akun');
        }
    });

    // ==========================================
    // 4. HELPER UI (ALERT & LOADING STATE)
    // ==========================================
    function showAlert(message, type = 'error') {
        authAlert.textContent = message;
        authAlert.classList.remove('hidden', 'bg-red-900/30', 'border-red-500/50', 'text-red-400', 'bg-green-900/30', 'border-green-500/50', 'text-green-400');

        if (type === 'success') {
            authAlert.classList.add('bg-green-900/30', 'border-green-500/50', 'text-green-400');
        } else {
            authAlert.classList.add('bg-red-900/30', 'border-red-500/50', 'text-red-400');
        }
    }

    function hideAlert() {
        authAlert.classList.add('hidden');
    }

    function setButtonLoading(button, isLoading, text) {
        button.disabled = isLoading;
        button.innerHTML = isLoading
            ? `<span class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span><span>${text}</span>`
            : `<span>${text}</span>`;
    }
});