document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('flipplay_token');
    const userStr = localStorage.getItem('flipplay_user');

    if (!token || !userStr) {
        window.location.href = 'auth.html';
        return;
    }

    const user = JSON.parse(userStr);
    if (user.role !== 'creator') {
        alert('Akses ditolak! Halaman ini khusus untuk role Creator.');
        window.location.href = 'index.html';
        return;
    }

    const form = document.getElementById('create-media-form');
    const alertBox = document.getElementById('studio-alert');
    const mediaListContainer = document.getElementById('studio-media-list');

    async function loadStudioMedia() {
        mediaListContainer.innerHTML = `<p class="col-span-full text-gray-400 text-sm">Memuat katalog...</p>`;
        try {
            const res = await fetch(`${API_CONFIG.BASE_URL}/media`, {
                headers: { 'Accept': 'application/json' }
            });
            const json = await res.json();
            const items = json.data || [];

            if (items.length === 0) {
                mediaListContainer.innerHTML = `<p class="col-span-full text-gray-500 text-sm py-8 text-center border border-gray-800 rounded-lg">Belum ada konten di database. Silakan upload di form samping.</p>`;
                return;
            }

            mediaListContainer.innerHTML = items.map(item => {
                const imgUrl = item.thumbnail_url || item.poster_url || `https://placehold.co/210x295/141414/888888?text=${encodeURIComponent(item.title)}`;
                return `
                    <div class="card-group group flex flex-col justify-between">
                        <div>
                            <div class="card-container">
                                <img src="${imgUrl}" alt="${item.title}" class="card-img"
                                     onerror="this.src='https://placehold.co/210x295/141414/888888?text=${encodeURIComponent(item.title)}'">
                            </div>
                            <div class="mt-2">
                                <span class="text-xs uppercase px-2 py-0.5 rounded bg-gray-800 text-gray-300">${item.type}</span>
                                <h3 class="card-title mt-1" title="${item.title}">${item.title}</h3>
                                <p class="text-xs text-gray-400 mt-1">${item.genre} • ⭐ ${item.rating}</p>
                            </div>
                        </div>
                        <button onclick="deleteCreatorMedia(${item.id})"
                                class="mt-3 w-full py-2 rounded-lg bg-red-900/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/50 text-xs font-semibold transition cursor-pointer">
                            Hapus Konten
                        </button>
                    </div>
                `;
            }).join('');
        } catch (err) {
            mediaListContainer.innerHTML = `<p class="col-span-full text-red-400 text-sm">Gagal memuat data dari server.</p>`;
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertBox.classList.add('hidden');
        const submitBtn = document.getElementById('btn-submit-media');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Mengunggah...';

        const formData = new FormData(form);

        try {
            const res = await fetch(`${API_CONFIG.BASE_URL}/creator-studio/media`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                body: formData
            });

            const result = await res.json();
            if (!res.ok) {
                const msg = result.errors ? Object.values(result.errors)[0][0] : result.message;
                throw new Error(msg || 'Gagal menyimpan konten.');
            }

            showStudioAlert('Konten & thumbnail berhasil dipublikasikan!', 'success');
            form.reset();
            loadStudioMedia();
        } catch (err) {
            showStudioAlert(err.message, 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Publikasikan Konten';
        }
    });

    window.deleteCreatorMedia = async (id) => {
        if (!confirm('Yakin ingin menghapus konten ini dari database?')) return;
        try {
            const res = await fetch(`${API_CONFIG.BASE_URL}/creator-studio/media/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });
            if (!res.ok) throw new Error('Gagal menghapus media.');
            loadStudioMedia();
        } catch (err) {
            alert(err.message);
        }
    };

    function showStudioAlert(msg, type) {
        alertBox.textContent = msg;
        alertBox.classList.remove('hidden');
        if (type === 'success') {
            alertBox.style.backgroundColor = 'rgba(20, 83, 45, 0.4)';
            alertBox.style.borderColor = '#22c55e';
            alertBox.style.color = '#86efac';
        } else {
            alertBox.style.backgroundColor = 'rgba(127, 29, 29, 0.4)';
            alertBox.style.borderColor = '#ef4444';
            alertBox.style.color = '#fca5a5';
        }
    }

    loadStudioMedia();
});