const searchInput = document.getElementById('search-input');
const searchButton = document.getElementById('search-button');
const resultsContainer = document.getElementById('results-container');
const searchInfo = document.getElementById('search-info');
const mainHeader = document.getElementById('main-header');
let debounceTimer;

// Search on Enter key
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const query = e.target.value.trim();
        if (query.length > 0) {
            performSearch(query);
        }
    }
});

// Search on button click
searchButton.addEventListener('click', () => {
    const query = searchInput.value.trim();
    if (query.length > 0) {
        performSearch(query);
    }
});

// Auto-search while typing (debounced)
searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    const query = e.target.value.trim();

    if (query.length === 0) {
        resultsContainer.innerHTML = '';
        searchInfo.innerHTML = '';
        mainHeader.classList.remove('compact');
        return;
    }

    debounceTimer = setTimeout(() => {
        performSearch(query);
    }, 800);
});

async function performSearch(query) {
    showLoading();
    mainHeader.classList.add('compact');

    try {
        // Step 1: Search for relevant pages
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*`;
        const searchResponse = await fetch(searchUrl);

        if (!searchResponse.ok) throw new Error('Search request failed');

        const searchData = await searchResponse.json();

        if (!searchData.query || !searchData.query.search || searchData.query.search.length === 0) {
            showNoResults();
            return;
        }

        // Step 2: Get details (extracts and images) for the top results
        const pageIds = searchData.query.search.map(result => result.pageid).join('|');
        const detailsUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&pageids=${pageIds}&format=json&pithumbsize=200&exintro&explaintext&origin=*`;

        const detailsResponse = await fetch(detailsUrl);
        if (!detailsResponse.ok) throw new Error('Details request failed');

        const detailsData = await detailsResponse.json();
        const pages = detailsData.query.pages;

        // Merge search results with details
        const results = searchData.query.search.map(result => {
            const details = pages[result.pageid];
            return {
                title: result.title,
                snippet: details.extract || result.snippet, // Use full extract if available
                pageid: result.pageid,
                thumbnail: details.thumbnail ? details.thumbnail.source : null,
                url: `https://en.wikipedia.org/?curid=${result.pageid}`
            };
        });

        displayResults(results, query);

    } catch (error) {
        console.error('Search failed:', error);
        showError();
    }
}

function displayResults(results, query) {
    resultsContainer.innerHTML = '';

    searchInfo.innerHTML = `
        <p>Himanshu ka Google found ${results.length} results for <strong>"${escapeHtml(query)}"</strong></p>
    `;

    results.forEach((result, index) => {
        const card = document.createElement('div');
        card.className = 'result-card';

        // Add thumbnail if available
        let imageHtml = '';
        if (result.thumbnail) {
            imageHtml = `<img src="${result.thumbnail}" alt="${escapeHtml(result.title)}" class="result-image">`;
        }

        card.innerHTML = `
            <div class="result-content-wrapper">
                <div class="result-text">
                    <div class="result-url">en.wikipedia.org › wiki › ${escapeHtml(result.title.replace(/ /g, '_'))}</div>
                    <a href="${result.url}" class="result-title-link" target="_blank" rel="noopener noreferrer">
                        <h2 class="result-title">${escapeHtml(result.title)}</h2>
                    </a>
                    <div class="result-snippet">${escapeHtml(truncateText(result.snippet, 300))}</div>
                </div>
                ${imageHtml}
            </div>
        `;

        // Staggered animation
        card.style.animation = `fadeInUp 0.4s ease-out ${index * 0.05}s backwards`;
        resultsContainer.appendChild(card);
    });
}

function showNoResults() {
    searchInfo.innerHTML = '';
    resultsContainer.innerHTML = `
        <div class="no-results">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <h3>No results found</h3>
            <p>Himanshu ka Google couldn't find anything. Try different keywords.</p>
        </div>
    `;
}

function showError() {
    searchInfo.innerHTML = '';
    resultsContainer.innerHTML = `
        <div class="error-message">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <h3>Something went wrong</h3>
            <p>Himanshu ka Google encountered an error. Please try again.</p>
        </div>
    `;
}

function showLoading() {
    searchInfo.innerHTML = '';
    resultsContainer.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <p>Himanshu ka Google is searching...</p>
        </div>
    `;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function truncateText(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
}
