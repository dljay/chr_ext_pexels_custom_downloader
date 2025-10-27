// Global variables
let parsedData = [];
let searchResults = [];
let apiKey = '';

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Load saved API key
  const stored = await chrome.storage.local.get(['pexelsApiKey']);
  if (stored.pexelsApiKey) {
    apiKey = stored.pexelsApiKey;
    document.getElementById('apiKey').value = apiKey;
  }

  // Event Listeners
  document.getElementById('saveApiKey').addEventListener('click', saveApiKey);
  document.getElementById('inputMode').addEventListener('change', handleModeChange);
  document.getElementById('parseBtn').addEventListener('click', handleBulkParse);
  document.getElementById('manualParseBtn').addEventListener('click', handleManualParse);
  document.getElementById('addEntryBtn').addEventListener('click', addManualEntry);
  document.getElementById('searchBtn').addEventListener('click', searchImages);
  document.getElementById('downloadAllBtn').addEventListener('click', downloadAll);

  // Manual entry remove buttons
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn-remove')) {
      e.target.closest('.manual-entry').remove();
    }
  });
});

// Save API Key
async function saveApiKey() {
  const key = document.getElementById('apiKey').value.trim();
  if (!key) {
    alert('❌ Please enter an API key');
    return;
  }
  apiKey = key;
  await chrome.storage.local.set({ pexelsApiKey: key });
  alert('✅ API Key saved successfully!');
}

// Handle input mode change
function handleModeChange() {
  const mode = document.getElementById('inputMode').value;
  const bulkMode = document.getElementById('bulkPasteMode');
  const manualMode = document.getElementById('manualMode');

  if (mode === 'bulk') {
    bulkMode.style.display = 'block';
    manualMode.style.display = 'none';
  } else {
    bulkMode.style.display = 'none';
    manualMode.style.display = 'block';
  }

  // Hide preview and results
  document.getElementById('previewSection').style.display = 'none';
  document.getElementById('resultsSection').style.display = 'none';
}

// Parse bulk input
function handleBulkParse() {
  const input = document.getElementById('bulkInput').value.trim();
  
  if (!input) {
    alert('❌ Please enter data to parse');
    return;
  }

  try {
    parsedData = parseBulkInput(input);
    displayPreview(parsedData);
  } catch (error) {
    alert(`❌ Parse Error: ${error.message}`);
  }
}

// Parse bulk input (Tab-separated)
function parseBulkInput(input) {
  const lines = input.split('\n').filter(line => line.trim());
  const results = [];

  lines.forEach((line, index) => {
    const columns = line.split('\t');
    
    if (columns.length !== 3) {
      throw new Error(`Line ${index + 1}: Expected 3 columns (separated by TAB), found ${columns.length}`);
    }

    const keyword = columns[0].trim();
    const preferredIdsStr = columns[1].trim();
    const ignoreIdsStr = columns[2].trim();

    if (!keyword) {
      throw new Error(`Line ${index + 1}: Keyword cannot be empty`);
    }

    const preferredIds = preferredIdsStr
      .split(',')
      .map(id => id.trim())
      .filter(id => id);

    const ignoreIds = ignoreIdsStr
      .split(',')
      .map(id => id.trim())
      .filter(id => id);

    results.push({
      keyword,
      preferredIds,
      ignoreIds
    });
  });

  if (results.length === 0) {
    throw new Error('No valid data found');
  }

  return results;
}

// Parse manual input
function handleManualParse() {
  const entries = document.querySelectorAll('.manual-entry');
  parsedData = [];

  entries.forEach((entry, index) => {
    const keyword = entry.querySelector('.keyword-input').value.trim();
    const preferredStr = entry.querySelector('.preferred-input').value.trim();
    const ignoreStr = entry.querySelector('.ignore-input').value.trim();

    if (!keyword) {
      alert(`❌ Entry ${index + 1}: Keyword is required`);
      throw new Error('Invalid entry');
    }

    const preferredIds = preferredStr
      .split(',')
      .map(id => id.trim())
      .filter(id => id);

    const ignoreIds = ignoreStr
      .split(',')
      .map(id => id.trim())
      .filter(id => id);

    parsedData.push({
      keyword,
      preferredIds,
      ignoreIds
    });
  });

  if (parsedData.length === 0) {
    alert('❌ Please add at least one entry');
    return;
  }

  displayPreview(parsedData);
}

// Add manual entry
function addManualEntry() {
  const container = document.getElementById('manualEntries');
  const entryHtml = `
    <div class="manual-entry">
      <div class="form-group">
        <label>Search Keyword:</label>
        <input type="text" class="keyword-input" placeholder="e.g., Grand Canyon">
      </div>
      <div class="form-group">
        <label>Preferred IDs (comma-separated):</label>
        <input type="text" class="preferred-input" placeholder="e.g., 2882603, 774123">
      </div>
      <div class="form-group">
        <label>Ignore IDs (comma-separated, use * to ignore all except preferred):</label>
        <input type="text" class="ignore-input" placeholder="e.g., 33041, 1882017 or *">
      </div>
      <button class="btn-remove">Remove</button>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', entryHtml);
}

// Display preview table
function displayPreview(data) {
  const section = document.getElementById('previewSection');
  const countDiv = document.getElementById('parsedCount');
  const tbody = document.getElementById('previewTableBody');

  countDiv.textContent = `✅ ${data.length} keyword(s) detected`;
  tbody.innerHTML = '';

  data.forEach((item, index) => {
    const row = `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${escapeHtml(item.keyword)}</strong></td>
        <td><span class="id-list">${item.preferredIds.join(', ') || '-'}</span></td>
        <td><span class="id-list">${item.ignoreIds.join(', ') || '-'}</span></td>
      </tr>
    `;
    tbody.insertAdjacentHTML('beforeend', row);
  });

  section.style.display = 'block';
  document.getElementById('resultsSection').style.display = 'none';
}

// Search images from Pexels API
async function searchImages() {
  if (!apiKey) {
    alert('❌ Please enter and save your Pexels API key first');
    return;
  }

  if (parsedData.length === 0) {
    alert('❌ Please parse data first');
    return;
  }

  // Show loading
  document.getElementById('loadingSection').style.display = 'block';
  document.getElementById('resultsSection').style.display = 'none';
  document.getElementById('previewSection').style.display = 'none';

  searchResults = [];

  try {
    for (let i = 0; i < parsedData.length; i++) {
      const item = parsedData[i];
      
      // Update progress
      document.getElementById('loadingText').textContent = `Searching images for: ${item.keyword}`;
      document.getElementById('progressInfo').textContent = `Progress: ${i + 1} / ${parsedData.length}`;

      // Fetch from API
      const images = await fetchFromPexelsAPI(item.keyword);
      
      console.log(`\n=== ${item.keyword} ===`);
      console.log(`API에서 받은 이미지 수: ${images.length}`);
      console.log(`preferred_id: ${item.preferredIds.join(',') || 'none'}`);
      console.log(`ignore_id: ${item.ignoreIds.join(',') || 'none'}`);

      // Apply filtering
      const filteredImages = filterImages(images, item.preferredIds, item.ignoreIds);
      
      // Select top 10 images (preferred first)
      const top10Images = filteredImages.slice(0, 10);
      
      console.log(`필터링 후 이미지 수: ${filteredImages.length}`);
      console.log(`상위 10개 선택됨: ${top10Images.length}개`);
      console.log(`최종 이미지 ID들: ${top10Images.map(img => img.id).join(', ')}`);

      searchResults.push({
        keyword: item.keyword,
        preferredIds: item.preferredIds,
        ignoreIds: item.ignoreIds,
        originalCount: images.length,
        filteredCount: filteredImages.length,
        images: top10Images
      });

      // Small delay to avoid rate limiting
      await sleep(500);
    }

    displayResults();
  } catch (error) {
    console.error('Search error:', error);
    alert(`❌ Error: ${error.message}`);
  } finally {
    document.getElementById('loadingSection').style.display = 'none';
  }
}

// Fetch images from Pexels API
async function fetchFromPexelsAPI(keyword) {
  const perPage = 100;
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(keyword)}&per_page=${perPage}&orientation=landscape`;

  const response = await fetch(url, {
    headers: {
      'Authorization': apiKey
    }
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Invalid API Key');
    } else if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please wait and try again.');
    } else {
      throw new Error(`API Error: ${response.status}`);
    }
  }

  const data = await response.json();
  return data.photos || [];
}

// Filter images based on preferred and ignore IDs
function filterImages(images, preferredIds, ignoreIds) {
  let filtered = [...images];

  // Convert IDs to strings for comparison
  const preferredIdsStr = preferredIds.map(id => String(id));
  const ignoreIdsStr = ignoreIds.map(id => String(id));

  // Step 1: Sort by preferred IDs (preferred first)
  if (preferredIdsStr.length > 0 && preferredIdsStr.some(id => id !== '')) {
    console.log('preferred_id 정렬 적용');
    filtered = filtered.sort((a, b) => {
      const aPreferred = preferredIdsStr.includes(String(a.id)) ? 1 : 0;
      const bPreferred = preferredIdsStr.includes(String(b.id)) ? 1 : 0;
      return bPreferred - aPreferred;
    });
  }

  // Step 2: Apply ignore filtering
  if (ignoreIdsStr.length > 0 && ignoreIdsStr.some(id => id !== '')) {
    const beforeCount = filtered.length;
    
    if (ignoreIdsStr.includes('*')) {
      console.log('ignore_id "*" 감지 - preferred_id만 포함');
      if (preferredIdsStr.length > 0 && preferredIdsStr.some(id => id !== '')) {
        filtered = filtered.filter(image => {
          return preferredIdsStr.includes(String(image.id));
        });
      } else {
        filtered = [];
      }
    } else {
      filtered = filtered.filter(image => {
        return !ignoreIdsStr.includes(String(image.id));
      });
    }

    console.log(`필터링 전: ${beforeCount}개, 필터링 후: ${filtered.length}개`);
  }

  return filtered;
}

// Display search results
function displayResults() {
  const container = document.getElementById('resultsContainer');
  container.innerHTML = '';

  searchResults.forEach((result, index) => {
    const resultHtml = `
      <div class="result-item">
        <div class="result-header">
          <div class="result-keyword">${index + 1}. ${escapeHtml(result.keyword)}</div>
          <div class="result-count">Top ${result.images.length} for download</div>
        </div>
        <div class="filter-info">
          Original: ${result.originalCount} → Filtered: ${result.filteredCount} → Selected: ${result.images.length}
          ${result.preferredIds.length > 0 ? ` (Preferred: ${result.preferredIds.length})` : ''}
          ${result.ignoreIds.includes('*') ? ' (Ignore: all except preferred)' : result.ignoreIds.length > 0 ? ` (Ignore: ${result.ignoreIds.length})` : ''}
        </div>
        <div class="image-list">
          ${result.images.map(img => `
            <div class="image-item">
              <span class="image-id">ID: ${img.id}</span>
              <span class="image-size">${img.width}×${img.height}</span>
              <span class="image-url">${img.src.original}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    container.insertAdjacentHTML('beforeend', resultHtml);
  });

  document.getElementById('resultsSection').style.display = 'block';
}

// Download all images
async function downloadAll() {
  if (searchResults.length === 0) {
    alert('❌ No images to download');
    return;
  }

  // Calculate total images
  const totalImages = searchResults.reduce((sum, result) => sum + result.images.length, 0);

  if (totalImages === 0) {
    alert('❌ No images found to download');
    return;
  }

  if (!confirm(`📥 Download ${totalImages} image(s)?\n\nImages will be saved to your Downloads folder.`)) {
    return;
  }

  // Show progress
  document.getElementById('downloadProgressSection').style.display = 'block';
  document.getElementById('downloadAllBtn').disabled = true;

  try {
    // Send to background script
    chrome.runtime.sendMessage({
      action: 'downloadImages',
      data: searchResults
    });

    // Listen for progress updates
    chrome.runtime.onMessage.addListener(function progressListener(message) {
      if (message.action === 'downloadProgress') {
        const percent = Math.round((message.downloaded / message.total) * 100);
        document.getElementById('progressBarFill').style.width = percent + '%';
        document.getElementById('progressBarFill').textContent = percent + '%';
        document.getElementById('downloadStatus').textContent = 
          `Downloading: ${message.downloaded} / ${message.total} (${message.currentKeyword})`;

        if (message.downloaded === message.total) {
          document.getElementById('downloadStatus').textContent = '✅ All downloads complete!';
          document.getElementById('downloadAllBtn').disabled = false;
          chrome.runtime.onMessage.removeListener(progressListener);
        }
      } else if (message.action === 'downloadError') {
        alert(`❌ Download error: ${message.error}`);
        document.getElementById('downloadAllBtn').disabled = false;
        chrome.runtime.onMessage.removeListener(progressListener);
      }
    });

  } catch (error) {
    console.error('Download error:', error);
    alert(`❌ Error: ${error.message}`);
    document.getElementById('downloadAllBtn').disabled = false;
  }
}

// Utility functions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

