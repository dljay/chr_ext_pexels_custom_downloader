// Background script for handling downloads

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'downloadImages') {
    handleDownloadImages(message.data);
  }
});

async function handleDownloadImages(searchResults) {
  let totalDownloaded = 0;
  const totalImages = searchResults.reduce((sum, result) => sum + result.images.length, 0);

  try {
    for (let folderIndex = 0; folderIndex < searchResults.length; folderIndex++) {
      const result = searchResults[folderIndex];
      const keyword = result.keyword;
      const folderName = `${folderIndex + 1} ${keyword}`;

      // Clean keyword for filename (remove spaces and special characters)
      const cleanKeyword = keyword.replace(/\s+/g, '');

      for (let imageIndex = 0; imageIndex < result.images.length; imageIndex++) {
        const image = result.images[imageIndex];
        const imageUrl = image.src.original;
        
        // Get file extension from URL
        const extension = getExtensionFromUrl(imageUrl) || 'jpg';
        
        // Create filename: Keyword_Index_WidthxHeight.ext
        const filename = `${folderName}/${cleanKeyword}_${imageIndex + 1}_${image.width}x${image.height}.${extension}`;

        try {
          // Download the image
          await downloadImage(imageUrl, filename);
          totalDownloaded++;

          // Send progress update
          chrome.runtime.sendMessage({
            action: 'downloadProgress',
            downloaded: totalDownloaded,
            total: totalImages,
            currentKeyword: keyword
          });

          // Small delay to avoid overwhelming the system
          await sleep(200);

        } catch (error) {
          console.error(`Failed to download image ${image.id}:`, error);
          // Continue with next image even if one fails
        }
      }
    }

  } catch (error) {
    console.error('Download process error:', error);
    chrome.runtime.sendMessage({
      action: 'downloadError',
      error: error.message
    });
  }
}

function downloadImage(url, filename) {
  return new Promise((resolve, reject) => {
    chrome.downloads.download({
      url: url,
      filename: filename,
      conflictAction: 'uniquify', // Automatically rename if file exists
      saveAs: false // Don't show save dialog
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        // Listen for download completion
        const listener = (delta) => {
          if (delta.id === downloadId && delta.state) {
            if (delta.state.current === 'complete') {
              chrome.downloads.onChanged.removeListener(listener);
              resolve(downloadId);
            } else if (delta.state.current === 'interrupted') {
              chrome.downloads.onChanged.removeListener(listener);
              reject(new Error('Download interrupted'));
            }
          }
        };
        chrome.downloads.onChanged.addListener(listener);
      }
    });
  });
}

function getExtensionFromUrl(url) {
  try {
    // Remove query parameters
    const urlWithoutParams = url.split('?')[0];
    const parts = urlWithoutParams.split('.');
    const ext = parts[parts.length - 1].toLowerCase();
    
    // Validate extension
    const validExtensions = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
    if (validExtensions.includes(ext)) {
      return ext;
    }
    return 'jpg'; // Default
  } catch (error) {
    return 'jpg'; // Default
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

