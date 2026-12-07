document.addEventListener('DOMContentLoaded', () => {

    // --- LOGIKA HAMBURGER MENU ---
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (hamburgerBtn && mobileMenu) {
        hamburgerBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
            mobileMenu.classList.toggle('flex');
        });
    }

    // ==========================================
    // STATE MANAGEMENT
    // ==========================================
    const appState = {
        anime: [],
        manga: [],
        drama: []
    };

    let currentAura = 'all';
    let hideNSFW = true; // Secara default, NSFW disembunyikan (Safe Mode ON)


    // 2. Tombol Aura
    const auraBtns = document.querySelectorAll('.aura-btn');
    auraBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            auraBtns.forEach(b => {
                b.classList.remove('bg-[var(--color-primary)]', 'text-white', 'shadow-md');
                b.classList.add('bg-gray-800', 'text-gray-300', 'border', 'border-gray-700');
            });
            e.target.classList.remove('bg-gray-800', 'text-gray-300', 'border', 'border-gray-700');
            e.target.classList.add('bg-[var(--color-primary)]', 'text-white', 'shadow-md');

            currentAura = e.target.dataset.aura;
            applyFiltersAndRender();
        });
    });


    // ==========================================
    // LOGIKA UNIFIED SEARCH (REAL-TIME API FETCH)
    // ==========================================
    let searchTimeout;
    const searchInputs = document.querySelectorAll('.search-input');

    searchInputs.forEach(input => {
        input.addEventListener('input', (e) => {
            const keyword = e.target.value.trim();
            searchInputs.forEach(inp => { if(inp !== e.target) inp.value = e.target.value; });

            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                fetchAllData(keyword);
            }, 600);
        });
    });


    // ==========================================
    // FUNGSI INTI: FILTER (TERMASUK NSFW) & RENDER
    // ==========================================
    function applyFiltersAndRender() {

        // --- Filter Anime ---
        const filteredAnime = appState.anime.filter(item => {
            // Blokir Kitsu Age Rating R18 (Hentai/Adult) jika hideNSFW = true
            if (hideNSFW && item.attributes.ageRating === 'R18') return false;

            let matchAura = true;
            if(currentAura === 'binge') matchAura = item.attributes.episodeCount >= 20;
            if(currentAura === 'top') matchAura = parseFloat(item.attributes.averageRating) > 75;
            if(currentAura === 'quick') matchAura = item.attributes.episodeCount > 0 && item.attributes.episodeCount < 15;
            return matchAura;
        });

        // --- Filter Manga ---
        const filteredManga = appState.manga.filter(item => {
            if (hideNSFW && item.attributes.ageRating === 'R18') return false;

            let matchAura = true;
            if(currentAura === 'binge') matchAura = item.attributes.chapterCount >= 50;
            if(currentAura === 'top') matchAura = parseFloat(item.attributes.averageRating) > 75;
            if(currentAura === 'quick') matchAura = item.attributes.chapterCount > 0 && item.attributes.chapterCount < 50;
            return matchAura;
        });

        // --- Filter Drama ---
        const filteredDrama = appState.drama.filter(item => {
            let matchAura = true;
            if(currentAura === 'binge') matchAura = item.show.averageRuntime >= 40;
            if(currentAura === 'top') matchAura = item.show.rating?.average > 7.5;
            if(currentAura === 'quick') matchAura = item.show.averageRuntime > 0 && item.show.averageRuntime < 40;
            return matchAura;
        });

        // Eksekusi Render ke HTML
        renderList('anime-container', filteredAnime, 'card-anime',
            item => item.attributes.canonicalTitle,
            item => item.attributes.posterImage?.medium || '',
            item => item.attributes.episodeCount ? `${item.attributes.episodeCount} Episodes` : 'Ongoing'
        );
        renderList('manga-container', filteredManga, 'card-manga',
            item => item.attributes.canonicalTitle,
            item => item.attributes.posterImage?.medium || '',
            item => item.attributes.chapterCount ? `${item.attributes.chapterCount} Chapters` : 'Ongoing'
        );
        renderList('drama-container', filteredDrama, 'card-drama',
            item => item.show.name,
            item => item.show.image?.medium || item.show.image?.original || '',
            item => item.show.network?.name || item.show.webChannel?.name || 'Drama'
        );
    }


    // ==========================================
    // FUNGSI API FETCH
    // ==========================================
    function fetchAllData(keyword = '') {
        // Secara default (saat beranda dimuat), tambahkan "&sort=-userCount"
        // agar Kitsu mengembalikan Anime & Manga yang paling populer/banyak ditonton.
        let animeUrl = 'https://kitsu.io/api/edge/anime?page[limit]=18&sort=-userCount';
        let mangaUrl = 'https://kitsu.io/api/edge/manga?page[limit]=18&sort=-userCount';
        let dramaUrl = 'https://api.tvmaze.com/search/shows?q=japan';

        if (keyword !== '') {
            // Jika user sedang mencari sesuatu, hapus sort populernya agar
            // API fokus mencari berdasarkan tingkat kecocokan kata kunci (relevansi).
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
            .catch(err => showError('anime-container', 'Gagal memuat daftar Anime.'));

        fetch(mangaUrl)
            .then(res => { if (!res.ok) throw new Error(); return res.json(); })
            .then(data => { appState.manga = data.data || []; applyFiltersAndRender(); })
            .catch(err => showError('manga-container', 'Gagal memuat daftar Manga.'));

        fetch(dramaUrl)
            .then(res => { if (!res.ok) throw new Error(); return res.json(); })
            .then(data => { appState.drama = (data || []).slice(0, 18); applyFiltersAndRender(); })
            .catch(err => showError('drama-container', 'Gagal memuat daftar Drama.'));
    }


    // ==========================================
    // FUNGSI HELPER UI
    // ==========================================
    function createCard(imageSrc, title, subtitle, categoryClass) {
        return `
            <div class="card-group group ${categoryClass}">
                <div class="card-container">
                    <img src="${imageSrc}" alt="${title}"
                         class="card-img"
                         onerror="this.src='https://via.placeholder.com/210x295/111/444?text=No+Image'">
                </div>
                <div>
                    <h3 class="card-title" title="${title}">
                        ${title}
                    </h3>
                    <p class="text-gray-400 text-sm mt-1">${subtitle}</p>
                </div>
            </div>
        `;
    }

    function renderList(containerId, data, categoryClass, titleExtractor, imgExtractor, subExtractor) {
        const container = document.getElementById(containerId);
        if (!container) return;
        if (data.length === 0) {
            container.innerHTML = `<div class="col-span-full py-8 text-center text-gray-500 font-medium">Tidak ada hasil yang sesuai dengan filter/pencarian saat ini.</div>`;
            return;
        }
        container.innerHTML = data.map(item => createCard(imgExtractor(item), titleExtractor(item), subExtractor(item), categoryClass)).join('');
    }

    function showLoading(containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = `<div class="col-span-full flex flex-col items-center justify-center py-12">
                    <div class="w-10 h-10 border-4 border-gray-700 border-t-blue-500 rounded-full animate-spin mb-4"></div>
                    <p class="text-gray-400 font-medium animate-pulse">Mencari data...</p></div>`;
        }
    }

    function showError(containerId, message) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = `<div class="col-span-full bg-red-900/20 border border-red-500/50 rounded-lg p-6 flex flex-col items-center text-center">
                    <p class="text-red-400 font-medium">${message}</p>
                    <button onclick="location.reload()" class="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md text-sm transition">Coba Lagi</button>
                </div>`;
        }
    }

    // ==========================================
// CEK STATUS SESI LOGIN USER
// ==========================================
function checkAuthStatus() {
    const token = localStorage.getItem('flipplay_token');
    const userStr = localStorage.getItem('flipplay_user');
    const navAuthBtn = document.getElementById('nav-auth-btn');

    if (token && userStr && navAuthBtn) {
        const user = JSON.parse(userStr);
        navAuthBtn.textContent = `Hai, ${user.username} (Keluar)`;
        navAuthBtn.href = '#';
        navAuthBtn.classList.replace('bg-[var(--color-primary)]', 'bg-gray-800');

        navAuthBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('flipplay_token');
            localStorage.removeItem('flipplay_user');
            window.location.reload();
        });
    }
}

checkAuthStatus();
    // Eksekusi Awal
    fetchAllData();
});