document.addEventListener('DOMContentLoaded', () => {

    const BASE_API_URL = (typeof API_CONFIG !== 'undefined' && API_CONFIG.BASE_URL)
        ? API_CONFIG.BASE_URL
        : 'http://127.0.0.1:8000/api';

    // ==========================================
    // 1. LOGIKA HAMBURGER MENU (MOBILE)
    // ==========================================
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (hamburgerBtn && mobileMenu) {
        hamburgerBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
            mobileMenu.classList.toggle('flex');
        });
    }

    // ==========================================
    // 2. HEADER AUTH, CREATOR STUDIO & MODAL KOLEKSI SAYA
    // ==========================================
    function initAuthAndCollectionUI() {
        const token = localStorage.getItem('flipplay_token');
        const userStr = localStorage.getItem('flipplay_user');
        const navAuthArea = document.getElementById('nav-auth-area');
        const navAuthBtn = document.getElementById('nav-auth-btn');
        const mobileAuthBtn = document.getElementById('mobile-auth-btn');
        const mobileStudioBtn = document.getElementById('mobile-studio-btn');
        const modal = document.getElementById('collection-modal');
        const closeModalBtn = document.getElementById('close-collection-modal');

        if (closeModalBtn && modal) {
            closeModalBtn.addEventListener('click', () => modal.classList.add('hidden'));
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.classList.add('hidden');
            });
        }

        if (token && userStr) {
            const user = JSON.parse(userStr);

            // Jika role creator, tampilkan tombol akses cepat keluar-masuk Creator Studio
            if (user.role === 'creator') {
                if (navAuthArea && navAuthBtn) {
                    const studioLink = document.createElement('a');
                    studioLink.href = 'studio.html';
                    studioLink.style.backgroundColor = '#dc2626';
                    studioLink.className = 'px-4 py-2 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition';
                    studioLink.textContent = 'Creator Studio';
                    navAuthArea.insertBefore(studioLink, navAuthBtn);
                }
                if (mobileStudioBtn) {
                    mobileStudioBtn.classList.remove('hidden');
                }
            }

            // Ubah tombol "Masuk / Daftar" menjadi @username
            if (navAuthBtn) {
                navAuthBtn.textContent = `@${user.username}`;
                navAuthBtn.href = '#';
                navAuthBtn.style.backgroundColor = '#1f2937';
                navAuthBtn.classList.add('border', 'border-gray-700', 'hover:text-white');

                navAuthBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    openUserCollectionModal(user, token);
                });
            }

            if (mobileAuthBtn) {
                mobileAuthBtn.textContent = `Koleksi @${user.username}`;
                mobileAuthBtn.href = '#';
                mobileAuthBtn.style.backgroundColor = '#1f2937';
                mobileAuthBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    if (mobileMenu) {
                        mobileMenu.classList.add('hidden');
                        mobileMenu.classList.remove('flex');
                    }
                    openUserCollectionModal(user, token);
                });
            }
        }
    }

    async function openUserCollectionModal(user, token) {
        const modal = document.getElementById('collection-modal');
        const grid = document.getElementById('user-collection-grid');
        const subtitle = document.getElementById('modal-user-subtitle');

        if (!modal || !grid) return;

        if (subtitle) {
            subtitle.textContent = `Akun: @${user.username} (${(user.role || 'user').toUpperCase()})`;
        }
        modal.classList.remove('hidden');
        grid.innerHTML = `<p class="col-span-full text-center text-gray-400 py-8">Memuat koleksi...</p>`;

        try {
            const res = await fetch(`${BASE_API_URL}/users/${user.id}/collection`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });

            if (res.status === 401) {
                alert('Sesi login telah berakhir. Silakan masuk kembali.');
                localStorage.removeItem('flipplay_token');
                localStorage.removeItem('flipplay_user');
                window.location.href = 'auth.html';
                return;
            }

            const json = await res.json();
            const collections = json.data?.collection || [];

            if (collections.length === 0) {
                grid.innerHTML = `<p class="col-span-full text-center text-gray-500 py-8">Koleksi masih kosong. Klik "+ Simpan ke Koleksi" pada anime, manga, atau drama favoritmu!</p>`;
                return;
            }

            grid.innerHTML = collections.map(item => {
                const imgUrl = item.thumbnail_url || item.poster_url || `https://placehold.co/210x295/141414/888888?text=${encodeURIComponent(item.title)}`;
                return `
                    <div class="bg-black border border-gray-800 rounded-lg overflow-hidden flex flex-col justify-between">
                        <div>
                            <img src="${imgUrl}" alt="${item.title}" class="card-img"
                                 onerror="this.src='https://placehold.co/210x295/141414/888888?text=${encodeURIComponent(item.title)}'">
                            <div class="p-3">
                                <span class="text-xs uppercase px-2 py-0.5 rounded bg-gray-800 text-gray-300">${item.type}</span>
                                <h4 class="card-title mt-1" title="${item.title}">${item.title}</h4>
                                <p class="text-xs text-gray-400 mt-1">⭐ ${item.rating || '-'}</p>
                            </div>
                        </div>
                        <div class="px-3 pb-3">
                            <button onclick="removeFromCollection(${item.id})"
                                    class="w-full py-1.5 rounded bg-red-900/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/50 text-xs font-semibold transition cursor-pointer">
                                Hapus
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        } catch (err) {
            grid.innerHTML = `<p class="col-span-full text-center text-red-400 py-8">Gagal memuat koleksi dari server Laravel.</p>`;
        }
    }

    window.removeFromCollection = async (mediaId) => {
        const token = localStorage.getItem('flipplay_token');
        const userStr = localStorage.getItem('flipplay_user');
        if (!token || !userStr) return;

        const user = JSON.parse(userStr);
        try {
            const res = await fetch(`${BASE_API_URL}/users/${user.id}/collection/${mediaId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                }
            });
            if (!res.ok) throw new Error('Gagal menghapus media dari koleksi.');
            openUserCollectionModal(user, token);
        } catch (err) {
            alert(err.message);
        }
    };

    // ==========================================
    // 3. STATE MANAGEMENT & AURA FILTER
    // ==========================================
    const appState = {
        anime: [],
        manga: [],
        drama: []
    };

    let currentAura = 'all';
    const hideNSFW = true;

    const auraBtns = document.querySelectorAll('.aura-btn');
    auraBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            auraBtns.forEach(b => {
                b.style.backgroundColor = '';
                b.classList.remove('text-white', 'shadow-md');
                b.classList.add('bg-gray-800', 'text-gray-300', 'border', 'border-gray-700');
            });
            e.target.classList.remove('bg-gray-800', 'text-gray-300', 'border', 'border-gray-700');
            e.target.style.backgroundColor = '#dc2626';
            e.target.classList.add('text-white', 'shadow-md');

            currentAura = e.target.dataset.aura;
            applyFiltersAndRender();
        });
    });

    // ==========================================
    // 4. UNIFIED SEARCH (BACKEND + KITSU + TVMAZE)
    // ==========================================
    let searchTimeout;
    const searchInputs = document.querySelectorAll('.search-input');

    searchInputs.forEach(input => {
        input.addEventListener('input', (e) => {
            const keyword = e.target.value.trim();
            searchInputs.forEach(inp => {
                if (inp !== e.target) inp.value = e.target.value;
            });

            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                fetchAllData(keyword);
                fetchBackendCatalog(keyword);
            }, 600);
        });
    });

    // ==========================================
    // 5. FILTER & RENDER SEMUA KATEGORI
    // ==========================================
    function applyFiltersAndRender() {
        const filteredAnime = appState.anime.filter(item => {
            if (hideNSFW && item.attributes.ageRating === 'R18') return false;
            if (currentAura === 'binge') return item.attributes.episodeCount >= 20;
            if (currentAura === 'top') return parseFloat(item.attributes.averageRating) > 75;
            if (currentAura === 'quick') return item.attributes.episodeCount > 0 && item.attributes.episodeCount < 15;
            return true;
        });

        const filteredManga = appState.manga.filter(item => {
            if (hideNSFW && item.attributes.ageRating === 'R18') return false;
            if (currentAura === 'binge') return item.attributes.chapterCount >= 50;
            if (currentAura === 'top') return parseFloat(item.attributes.averageRating) > 75;
            if (currentAura === 'quick') return item.attributes.chapterCount > 0 && item.attributes.chapterCount < 50;
            return true;
        });

        const filteredDrama = appState.drama.filter(item => {
            if (currentAura === 'binge') return item.show.averageRuntime >= 40;
            if (currentAura === 'top') return item.show.rating?.average > 7.5;
            if (currentAura === 'quick') return item.show.averageRuntime > 0 && item.show.averageRuntime < 40;
            return true;
        });

        renderList(
            'anime-container',
            filteredAnime,
            'card-anime',
            item => item.attributes.canonicalTitle,
            item => item.attributes.posterImage?.medium || '',
            item => item.attributes.episodeCount ? `${item.attributes.episodeCount} Episodes` : 'Ongoing',
            item => ({
                title: item.attributes.canonicalTitle,
                type: 'anime',
                genre: 'Anime Series',
                total_episodes: item.attributes.episodeCount || 1,
                rating: item.attributes.averageRating ? (parseFloat(item.attributes.averageRating) / 10).toFixed(1) : 8.0,
                poster_url: item.attributes.posterImage?.medium || ''
            })
        );

        renderList(
            'manga-container',
            filteredManga,
            'card-manga',
            item => item.attributes.canonicalTitle,
            item => item.attributes.posterImage?.medium || '',
            item => item.attributes.chapterCount ? `${item.attributes.chapterCount} Chapters` : 'Ongoing',
            item => ({
                title: item.attributes.canonicalTitle,
                type: 'manga',
                genre: 'Manga Series',
                total_episodes: item.attributes.chapterCount || 1,
                rating: item.attributes.averageRating ? (parseFloat(item.attributes.averageRating) / 10).toFixed(1) : 8.0,
                poster_url: item.attributes.posterImage?.medium || ''
            })
        );

        renderList(
            'drama-container',
            filteredDrama,
            'card-drama',
            item => item.show.name,
            item => item.show.image?.medium || item.show.image?.original || '',
            item => item.show.network?.name || item.show.webChannel?.name || 'Drama',
            item => ({
                title: item.show.name,
                type: 'drama',
                genre: (item.show.genres && item.show.genres.length > 0) ? item.show.genres.join(', ') : 'Drama',
                total_episodes: 1,
                rating: item.show.rating?.average || 7.5,
                poster_url: item.show.image?.medium || item.show.image?.original || ''
            })
        );
    }

    // ==========================================
    // 6. FETCH DATA DARI BACKEND LARAVEL & PUBLIC API
    // ==========================================
    async function fetchBackendCatalog(keyword = '') {
        const container = document.getElementById('backend-media-container');
        if (!container) return;

        showLoading('backend-media-container');

        try {
            const url = keyword
                ? `${BASE_API_URL}/media?search=${encodeURIComponent(keyword)}`
                : `${BASE_API_URL}/media`;

            const res = await fetch(url, {
                headers: { 'Accept': 'application/json' }
            });

            if (!res.ok) throw new Error('Gagal mengambil data dari server Laravel.');

            const json = await res.json();
            const items = json.data || [];

            if (items.length === 0) {
                container.innerHTML = `<div class="col-span-full py-6 text-center text-gray-500 text-sm">Belum ada rilisan dari Creator Studio yang sesuai.</div>`;
                return;
            }

            container.innerHTML = items.map(item => createCard(
                item.thumbnail_url || item.poster_url || '',
                item.title,
                `${item.type.toUpperCase()} • ⭐ ${item.rating}`,
                'card-creator',
                {
                    id: item.id,
                    title: item.title,
                    type: item.type
                }
            )).join('');
        } catch (err) {
            showError('backend-media-container', 'Tidak dapat terhubung ke Backend Laravel (pastikan php artisan serve aktif).');
        }
    }

    function fetchAllData(keyword = '') {
        let animeUrl = 'https://kitsu.io/api/edge/anime?page[limit]=18&sort=-userCount';
        let mangaUrl = 'https://kitsu.io/api/edge/manga?page[limit]=18&sort=-userCount';
        let dramaUrl = 'https://api.tvmaze.com/search/shows?q=japan';

        if (keyword !== '') {
            animeUrl = `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(keyword)}&page[limit]=18`;
            mangaUrl = `https://kitsu.io/api/edge/manga?filter[text]=${encodeURIComponent(keyword)}&page[limit]=18`;
            dramaUrl = `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(keyword)}`;
        }

        showLoading('anime-container');
        showLoading('manga-container');
        showLoading('drama-container');

        fetch(animeUrl)
            .then(res => { if (!res.ok) throw new Error(); return res.json(); })
            .then(data => { appState.anime = data.data || []; applyFiltersAndRender(); })
            .catch(() => showError('anime-container', 'Gagal memuat daftar Anime.'));

        fetch(mangaUrl)
            .then(res => { if (!res.ok) throw new Error(); return res.json(); })
            .then(data => { appState.manga = data.data || []; applyFiltersAndRender(); })
            .catch(() => showError('manga-container', 'Gagal memuat daftar Manga.'));

        fetch(dramaUrl)
            .then(res => { if (!res.ok) throw new Error(); return res.json(); })
            .then(data => { appState.drama = (data || []).slice(0, 18); applyFiltersAndRender(); })
            .catch(() => showError('drama-container', 'Gagal memuat daftar Drama.'));
    }

    // ==========================================
    // 7. SIMPAN KE KOLEKSI (UNIVERSAL: CREATOR + KITSU + TVMAZE)
    // ==========================================
    window.handleAddCollection = async (encodedPayload) => {
        const token = localStorage.getItem('flipplay_token');
        const userStr = localStorage.getItem('flipplay_user');

        if (!token || !userStr) {
            alert('Silakan login terlebih dahulu untuk menyimpan tontonan ke koleksi!');
            window.location.href = 'auth.html';
            return;
        }

        const user = JSON.parse(userStr);
        const payload = JSON.parse(decodeURIComponent(encodedPayload));

        try {
            let targetMediaId = payload.id;

            // Jika media berasal dari Kitsu/TVMaze (belum punya ID database Laravel), daftarkan dulu
            if (!targetMediaId) {
                const syncRes = await fetch(`${BASE_API_URL}/media/sync-catalog`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });
                const syncData = await syncRes.json();
                if (!syncRes.ok) throw new Error(syncData.message || 'Gagal menyinkronkan media ke database.');
                targetMediaId = syncData.data.id;
            }

            // Simpan relasi ke koleksi user (POST /api/users/{id}/collection)
            const colRes = await fetch(`${BASE_API_URL}/users/${user.id}/collection`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ media_id: targetMediaId })
            });

            const colData = await colRes.json();
            if (!colRes.ok) throw new Error(colData.message || 'Gagal menambahkan ke koleksi.');

            alert(`"${payload.title}" berhasil ditambahkan ke koleksi @${user.username}!`);
        } catch (err) {
            alert(err.message);
        }
    };

    // ==========================================
    // 8. HELPER UI (CARD, RENDER LIST, LOADING, ERROR)
    // ==========================================
    function createCard(imageSrc, title, subtitle, categoryClass, mediaPayload) {
        const safePayload = encodeURIComponent(JSON.stringify(mediaPayload));
        const fallbackImg = `https://placehold.co/210x295/141414/666666?text=${encodeURIComponent(title)}`;

        return `
            <div class="card-group group ${categoryClass} flex flex-col justify-between">
                <div>
                    <div class="card-container">
                        <img src="${imageSrc || fallbackImg}" alt="${title}"
                             class="card-img"
                             onerror="this.src='${fallbackImg}'">
                    </div>
                    <div>
                        <h3 class="card-title" title="${title}">
                            ${title}
                        </h3>
                        <p class="text-gray-400 text-sm mt-1">${subtitle}</p>
                    </div>
                </div>
                <button onclick="handleAddCollection('${safePayload}')"
                        class="mt-3 w-full py-2 rounded-lg bg-gray-900 hover:bg-red-600 border border-gray-800 hover:border-red-600 text-xs font-semibold text-gray-200 hover:text-white transition cursor-pointer">
                    + Simpan ke Koleksi
                </button>
            </div>
        `;
    }

    function renderList(containerId, data, categoryClass, titleExtractor, imgExtractor, subExtractor, payloadExtractor) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (data.length === 0) {
            container.innerHTML = `<div class="col-span-full py-8 text-center text-gray-500 font-medium">Tidak ada hasil yang sesuai dengan filter/pencarian saat ini.</div>`;
            return;
        }

        container.innerHTML = data.map(item => createCard(
            imgExtractor(item),
            titleExtractor(item),
            subExtractor(item),
            categoryClass,
            payloadExtractor(item)
        )).join('');
    }

    function showLoading(containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = `<div class="col-span-full flex flex-col items-center justify-center py-12">
                    <div class="w-10 h-10 border-4 border-gray-700 border-t-red-600 rounded-full animate-spin mb-4"></div>
                    <p class="text-gray-400 font-medium animate-pulse">Mencari data...</p></div>`;
        }
    }

    function showError(containerId, message) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = `<div class="col-span-full bg-red-900/20 border border-red-500/50 rounded-lg p-6 flex flex-col items-center text-center">
                    <p class="text-red-400 font-medium">${message}</p>
                    <button onclick="location.reload()" style="background-color: #dc2626;" class="mt-4 px-4 py-2 hover:opacity-90 text-white rounded-md text-sm transition cursor-pointer">Coba Lagi</button>
                </div>`;
        }
    }

    // ==========================================
    // 9. EKSEKUSI AWAL
    // ==========================================
    initAuthAndCollectionUI();
    fetchBackendCatalog();
    fetchAllData();
});