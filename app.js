/* ========================================
   ColorCollage — Core Application Logic
   ======================================== */

(function () {
  'use strict';

  // ── State ──
  let currentImage = null;
  let currentPalette = [];
  let colorCount = 5;
  let imageData = null;

  // ── DOM References ──
  const uploadZone = document.getElementById('upload-zone');
  const uploadTrigger = document.getElementById('upload-trigger');
  const fileInput = document.getElementById('file-input');
  const appArea = document.getElementById('app-area');
  const actionBar = document.getElementById('action-bar');
  const imageCanvas = document.getElementById('image-canvas');
  const swatchesContainer = document.getElementById('swatches-container');
  const btnExtract = document.getElementById('btn-extract');
  const btnDownload = document.getElementById('btn-download');
  const btnPoster = document.getElementById('btn-poster');
  const countButtons = document.querySelectorAll('.btn-count');
  const exportModal = document.getElementById('export-modal');
  const posterModal = document.getElementById('poster-modal');
  const posterCanvas = document.getElementById('poster-canvas');
  const posterDownload = document.getElementById('poster-download');

  // ── Upload Handling ──
  uploadTrigger.addEventListener('click', () => fileInput.click());
  uploadTrigger.setAttribute('tabindex', '0');
  uploadTrigger.setAttribute('role', 'button');
  uploadTrigger.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) handleFile(e.target.files[0]);
  });

  uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
  });

  uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('dragover');
  });

  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) handleFile(file);
  });

  function handleFile(file) {
    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('File too large. Max 5MB please.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        currentImage = img;
        processImage(img);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
    fileInput.value = ''; // Allow re-uploading same file
  }

  // ── Image Processing ──
  function processImage(img) {
    const ctx = imageCanvas.getContext('2d');
    const maxDim = 1000;
    let w = img.naturalWidth;
    let h = img.naturalHeight;

    if (w > maxDim || h > maxDim) {
      const scale = Math.min(maxDim / w, maxDim / h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }

    imageCanvas.width = w;
    imageCanvas.height = h;
    ctx.drawImage(img, 0, 0, w, h);
    imageData = ctx.getImageData(0, 0, w, h);

    extractAndDisplay();

    uploadZone.classList.add('hidden');
    appArea.classList.remove('hidden');
    actionBar.classList.remove('hidden');
  }

  // ── K-Means Color Extraction ──
  function extractAndDisplay() {
    if (!imageData) return;
    const pixels = samplePixels(imageData);
    const centroids = kMeans(pixels, colorCount, 10);
    currentPalette = centroids.map(c => ({
      r: c[0], g: c[1], b: c[2],
      hex: rgbToHex(c[0], c[1], c[2]),
      hsl: rgbToHsl(c[0], c[1], c[2]),
      name: nearestColorName(c[0], c[1], c[2])
    })).sort((a, b) => luminance(b) - luminance(a));
    renderSwatches();
  }

  function samplePixels(imgData) {
    const data = imgData.data;
    const pixels = [];
    const step = 4; // Sample every 4th pixel for performance
    for (let i = 0; i < data.length; i += 4 * step) {
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 128) continue; // Skip transparent
      // Skip near-black and near-white to avoid muddy results
      if (r < 15 && g < 15 && b < 15) continue;
      if (r > 240 && g > 240 && b > 240) continue;
      pixels.push([r, g, b]);
    }
    return pixels;
  }

  function colorDistance(a, b) {
    const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
    return dr * dr + dg * dg + db * db;
  }

  function kMeans(pixels, k, maxIterations) {
    if (pixels.length === 0) return Array.from({ length: k }, () => [128, 128, 128]);

    // Initialize centroids from random pixels (maximin for better spread)
    let centroids = [];
    centroids.push(pixels[Math.floor(Math.random() * pixels.length)]);
    for (let i = 1; i < k; i++) {
      let maxDist = -1, bestIdx = 0;
      for (let p = 0; p < pixels.length; p++) {
        let minDist = Infinity;
        for (let c of centroids) {
          const d = colorDistance(pixels[p], c);
          if (d < minDist) minDist = d;
        }
        if (minDist > maxDist) { maxDist = minDist; bestIdx = p; }
      }
      centroids.push(pixels[bestIdx]);
    }

    for (let iter = 0; iter < maxIterations; iter++) {
      const clusters = Array.from({ length: k }, () => []);
      for (let pixel of pixels) {
        let minDist = Infinity, bestIdx = 0;
        for (let i = 0; i < k; i++) {
          const d = colorDistance(pixel, centroids[i]);
          if (d < minDist) { minDist = d; bestIdx = i; }
        }
        clusters[bestIdx].push(pixel);
      }

      for (let i = 0; i < k; i++) {
        if (clusters[i].length === 0) continue;
        let r = 0, g = 0, b = 0;
        for (let p of clusters[i]) { r += p[0]; g += p[1]; b += p[2]; }
        centroids[i] = [
          Math.round(r / clusters[i].length),
          Math.round(g / clusters[i].length),
          Math.round(b / clusters[i].length)
        ];
      }
    }
    return centroids;
  }

  // ── Color Conversions ──
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  }

  function luminance(c) {
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  }

  // ── Color Name Lookup (compact) ──
  const namedColors = [
    { name: 'Maroon', r: 128, g: 0, b: 0 }, { name: 'Dark Red', r: 139, g: 0, b: 0 },
    { name: 'Brown', r: 165, g: 42, b: 42 }, { name: 'Firebrick', r: 178, g: 34, b: 34 },
    { name: 'Crimson', r: 220, g: 20, b: 60 }, { name: 'Red', r: 255, g: 0, b: 0 },
    { name: 'Tomato', r: 255, g: 99, b: 71 }, { name: 'Coral', r: 255, g: 127, b: 80 },
    { name: 'Indian Red', r: 205, g: 92, b: 92 }, { name: 'Light Coral', r: 240, g: 128, b: 128 },
    { name: 'Dark Salmon', r: 233, g: 150, b: 122 }, { name: 'Salmon', r: 250, g: 128, b: 114 },
    { name: 'Light Salmon', r: 255, g: 160, b: 122 }, { name: 'Orange Red', r: 255, g: 69, b: 0 },
    { name: 'Dark Orange', r: 255, g: 140, b: 0 }, { name: 'Orange', r: 255, g: 165, b: 0 },
    { name: 'Gold', r: 255, g: 215, b: 0 }, { name: 'Dark Golden Rod', r: 184, g: 134, b: 11 },
    { name: 'Golden Rod', r: 218, g: 165, b: 32 }, { name: 'Pale Golden Rod', r: 238, g: 232, b: 170 },
    { name: 'Dark Khaki', r: 189, g: 183, b: 107 }, { name: 'Khaki', r: 240, g: 230, b: 140 },
    { name: 'Olive', r: 128, g: 128, b: 0 }, { name: 'Yellow', r: 255, g: 255, b: 0 },
    { name: 'Yellow Green', r: 154, g: 205, b: 50 }, { name: 'Dark Olive Green', r: 85, g: 107, b: 47 },
    { name: 'Olive Drab', r: 107, g: 142, b: 35 }, { name: 'Lawn Green', r: 124, g: 252, b: 0 },
    { name: 'Chartreuse', r: 127, g: 255, b: 0 }, { name: 'Green Yellow', r: 173, g: 255, b: 47 },
    { name: 'Dark Green', r: 0, g: 100, b: 0 }, { name: 'Green', r: 0, g: 128, b: 0 },
    { name: 'Forest Green', r: 34, g: 139, b: 34 }, { name: 'Lime', r: 0, g: 255, b: 0 },
    { name: 'Lime Green', r: 50, g: 205, b: 50 }, { name: 'Spring Green', r: 0, g: 255, b: 127 },
    { name: 'Sea Green', r: 46, g: 139, b: 87 }, { name: 'Medium Sea Green', r: 60, g: 179, b: 113 },
    { name: 'Light Sea Green', r: 32, g: 178, b: 170 }, { name: 'Dark Cyan', r: 0, g: 139, b: 139 },
    { name: 'Teal', r: 0, g: 128, b: 128 }, { name: 'Aqua', r: 0, g: 255, b: 255 },
    { name: 'Cyan', r: 0, g: 255, b: 255 }, { name: 'Dark Turquoise', r: 0, g: 206, b: 209 },
    { name: 'Turquoise', r: 64, g: 224, b: 208 }, { name: 'Medium Turquoise', r: 72, g: 209, b: 204 },
    { name: 'Cadet Blue', r: 95, g: 158, b: 160 }, { name: 'Steel Blue', r: 70, g: 130, b: 180 },
    { name: 'Light Steel Blue', r: 176, g: 196, b: 222 }, { name: 'Powder Blue', r: 176, g: 224, b: 230 },
    { name: 'Light Blue', r: 173, g: 216, b: 230 }, { name: 'Sky Blue', r: 135, g: 206, b: 235 },
    { name: 'Deep Sky Blue', r: 0, g: 191, b: 255 }, { name: 'Dodger Blue', r: 30, g: 144, b: 255 },
    { name: 'Cornflower Blue', r: 100, g: 149, b: 237 }, { name: 'Royal Blue', r: 65, g: 105, b: 225 },
    { name: 'Blue', r: 0, g: 0, b: 255 }, { name: 'Medium Blue', r: 0, g: 0, b: 205 },
    { name: 'Dark Blue', r: 0, g: 0, b: 139 }, { name: 'Navy', r: 0, g: 0, b: 128 },
    { name: 'Midnight Blue', r: 25, g: 25, b: 112 }, { name: 'Lavender', r: 230, g: 230, b: 250 },
    { name: 'Thistle', r: 216, g: 191, b: 216 }, { name: 'Plum', r: 221, g: 160, b: 221 },
    { name: 'Violet', r: 238, g: 130, b: 238 }, { name: 'Orchid', r: 218, g: 112, b: 214 },
    { name: 'Magenta', r: 255, g: 0, b: 255 }, { name: 'Medium Orchid', r: 186, g: 85, b: 211 },
    { name: 'Medium Purple', r: 147, g: 112, b: 219 }, { name: 'Blue Violet', r: 138, g: 43, b: 226 },
    { name: 'Dark Violet', r: 148, g: 0, b: 211 }, { name: 'Dark Orchid', r: 153, g: 50, b: 204 },
    { name: 'Dark Magenta', r: 139, g: 0, b: 139 }, { name: 'Purple', r: 128, g: 0, b: 128 },
    { name: 'Indigo', r: 75, g: 0, b: 130 }, { name: 'Slate Blue', r: 106, g: 90, b: 205 },
    { name: 'Dark Slate Blue', r: 72, g: 61, b: 139 }, { name: 'Rebecca Purple', r: 102, g: 51, b: 153 },
    { name: 'Hot Pink', r: 255, g: 105, b: 180 }, { name: 'Deep Pink', r: 255, g: 20, b: 147 },
    { name: 'Pale Violet Red', r: 219, g: 112, b: 147 }, { name: 'Medium Violet Red', r: 199, g: 21, b: 133 },
    { name: 'Light Pink', r: 255, g: 182, b: 193 }, { name: 'Pink', r: 255, g: 192, b: 203 },
    { name: 'Antique White', r: 250, g: 235, b: 215 }, { name: 'Beige', r: 245, g: 245, b: 220 },
    { name: 'Bisque', r: 255, g: 228, b: 196 }, { name: 'Blanched Almond', r: 255, g: 235, b: 205 },
    { name: 'Wheat', r: 245, g: 222, b: 179 }, { name: 'Corn Silk', r: 255, g: 248, b: 220 },
    { name: 'Lemon Chiffon', r: 255, g: 250, b: 205 }, { name: 'Light Golden Rod Yellow', r: 250, g: 250, b: 210 },
    { name: 'Light Yellow', r: 255, g: 255, b: 224 }, { name: 'Saddle Brown', r: 139, g: 69, b: 19 },
    { name: 'Sienna', r: 160, g: 82, b: 45 }, { name: 'Chocolate', r: 210, g: 105, b: 30 },
    { name: 'Peru', r: 205, g: 133, b: 63 }, { name: 'Sandy Brown', r: 244, g: 164, b: 96 },
    { name: 'Burly Wood', r: 222, g: 184, b: 135 }, { name: 'Tan', r: 210, g: 180, b: 140 },
    { name: 'Rosy Brown', r: 188, g: 143, b: 143 }, { name: 'Moccasin', r: 255, g: 228, b: 181 },
    { name: 'Navajo White', r: 255, g: 222, b: 173 }, { name: 'Peach Puff', r: 255, g: 218, b: 185 },
    { name: 'Misty Rose', r: 255, g: 228, b: 225 }, { name: 'Lavender Blush', r: 255, g: 240, b: 245 },
    { name: 'Linen', r: 250, g: 240, b: 230 }, { name: 'Old Lace', r: 253, g: 245, b: 230 },
    { name: 'Papaya Whip', r: 255, g: 239, b: 213 }, { name: 'Sea Shell', r: 255, g: 245, b: 238 },
    { name: 'Mint Cream', r: 245, g: 255, b: 250 }, { name: 'Slate Gray', r: 112, g: 128, b: 144 },
    { name: 'Light Slate Gray', r: 119, g: 136, b: 153 }, { name: 'Light Steel Gray', r: 176, g: 196, b: 222 },
    { name: 'Dark Slate Gray', r: 47, g: 79, b: 79 }, { name: 'Dim Gray', r: 105, g: 105, b: 105 },
    { name: 'Gray', r: 128, g: 128, b: 128 }, { name: 'Dark Gray', r: 169, g: 169, b: 169 },
    { name: 'Silver', r: 192, g: 192, b: 192 }, { name: 'Light Gray', r: 211, g: 211, b: 211 },
    { name: 'Gainsboro', r: 220, g: 220, b: 220 }, { name: 'White Smoke', r: 245, g: 245, b: 245 },
    { name: 'Alice Blue', r: 240, g: 248, b: 255 }, { name: 'Honeydew', r: 240, g: 255, b: 240 },
    { name: 'Ivory', r: 255, g: 255, b: 240 }, { name: 'Azure', r: 240, g: 255, b: 255 },
    { name: 'Snow', r: 255, g: 250, b: 250 }, { name: 'Black', r: 0, g: 0, b: 0 },
    { name: 'White', r: 255, g: 255, b: 255 }, { name: 'Cream', r: 255, g: 253, b: 208 },
    { name: 'Dusty Rose', r: 220, g: 168, b: 168 }, { name: 'Sage', r: 138, g: 154, b: 130 },
    { name: 'Dusty Blue', r: 168, g: 180, b: 200 }, { name: 'Mustard', r: 255, g: 219, b: 88 },
    { name: 'Terracotta', r: 226, g: 114, b: 91 }, { name: 'Slate', r: 112, g: 128, b: 144 },
    { name: 'Charcoal', r: 54, g: 69, b: 79 }, { name: 'Coral Pink', r: 248, g: 131, b: 121 },
    { name: 'Peach', r: 255, g: 218, b: 185 }, { name: 'Mint', r: 189, g: 252, b: 201 },
    { name: 'Lilac', r: 200, g: 162, b: 200 }, { name: 'Denim', r: 21, g: 96, b: 189 },
    { name: 'Cobalt', r: 0, g: 71, b: 171 }, { name: 'Emerald', r: 80, g: 200, b: 120 },
    { name: 'Ruby', r: 224, g: 17, b: 95 }, { name: 'Amber', r: 255, g: 191, b: 0 },
    { name: 'Sapphire', r: 15, g: 82, b: 186 }, { name: 'Topaz', r: 255, g: 200, b: 124 },
    { name: 'Amethyst', r: 153, g: 102, b: 204 }, { name: 'Jade', r: 0, g: 168, b: 107 },
    { name: 'Pearl', r: 234, g: 224, b: 200 }, { name: 'Onyx', r: 53, g: 56, b: 57 },
    { name: 'Quartz', r: 81, g: 72, b: 79 }, { name: 'Sand', r: 194, g: 178, b: 128 },
    { name: 'Clay', r: 184, g: 125, b: 109 }, { name: 'Fog', r: 203, g: 202, b: 205 },
    { name: 'Rose Gold', r: 183, g: 110, b: 121 }, { name: 'Burgundy', r: 128, g: 0, b: 32 },
    { name: 'Mauve', r: 224, g: 176, b: 255 }, { name: 'Taupe', r: 72, g: 60, b: 50 },
    { name: 'Ochre', r: 204, g: 119, b: 34 }, { name: 'Cerulean', r: 0, g: 123, b: 167 },
    { name: 'Fuchsia', r: 255, g: 0, b: 255 }, { name: 'Crimson', r: 220, g: 20, b: 60 },
    { name: 'Forest', r: 34, g: 139, b: 34 },
    { name: 'Ocean', r: 0, g: 119, b: 190 }, { name: 'Sunset', r: 253, g: 94, b: 83 },
    { name: 'Dusk', r: 78, g: 81, b: 139 }, { name: 'Dawn', r: 255, g: 222, b: 173 },
    { name: 'Mist', r: 220, g: 228, b: 236 }, { name: 'Shadow', r: 95, g: 95, b: 95 },
    { name: 'Ash', r: 178, g: 178, b: 178 }, { name: 'Smoke', r: 115, g: 130, b: 118 }
  ];

  function nearestColorName(r, g, b) {
    let minDist = Infinity, best = 'Custom';
    for (let c of namedColors) {
      const d = (r - c.r) ** 2 + (g - c.g) ** 2 + (b - c.b) ** 2;
      if (d < minDist) { minDist = d; best = c.name; }
    }
    return best;
  }

  // ── Render Swatches ──
  function renderSwatches() {
    swatchesContainer.innerHTML = '';
    currentPalette.forEach((color, idx) => {
      const card = document.createElement('div');
      card.className = 'swatch-card';
      card.innerHTML = `
        <div class="swatch-color" style="background:${color.hex}"></div>
        <div class="swatch-info">
          <div class="swatch-name">${color.name}</div>
          <div class="swatch-values">
            <span class="swatch-value" data-val="${color.hex}">${color.hex}</span>
            <span class="swatch-value" data-val="rgb(${color.r}, ${color.g}, ${color.b})">rgb(${color.r}, ${color.g}, ${color.b})</span>
            <span class="swatch-value" data-val="${color.hsl}">${color.hsl}</span>
          </div>
          <button class="swatch-copy-btn" data-idx="${idx}">Copy All</button>
        </div>
      `;
      swatchesContainer.appendChild(card);
    });

    // Attach copy handlers
    swatchesContainer.querySelectorAll('.swatch-value').forEach(el => {
      el.addEventListener('click', () => copyToClipboard(el.dataset.val));
    });
    swatchesContainer.querySelectorAll('.swatch-copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = currentPalette[btn.dataset.idx];
        const text = `${c.name}\n${c.hex}\nrgb(${c.r}, ${c.g}, ${c.b})\n${c.hsl}`;
        copyToClipboard(text);
      });
    });
  }

  // ── Clipboard ──
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard!'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Copied to clipboard!');
    }
  }

  // ── Toast ──
  let toastEl = null;
  function showToast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => toastEl.classList.remove('show'), 2000);
  }

  // ── Color Count Toggle ──
  countButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      countButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      colorCount = parseInt(btn.dataset.count);
      if (imageData) extractAndDisplay();
    });
  });

  // ── Extract Again ──
  btnExtract.addEventListener('click', () => {
    if (imageData) extractAndDisplay();
  });

  // ── Export Modal ──
  btnDownload.addEventListener('click', () => {
    exportModal.classList.remove('hidden');
  });

  document.getElementById('modal-close').addEventListener('click', () => {
    exportModal.classList.add('hidden');
  });

  exportModal.addEventListener('click', (e) => {
    if (e.target === exportModal) exportModal.classList.add('hidden');
  });

  exportModal.querySelectorAll('.btn-export').forEach(btn => {
    btn.addEventListener('click', () => {
      const format = btn.dataset.format;
      if (format === 'json') exportJSON();
      else if (format === 'css') exportCSS();
      exportModal.classList.add('hidden');
    });
  });

  function exportJSON() {
    const data = {
      name: 'ColorCollage Palette',
      extractedFrom: 'image',
      colors: currentPalette.map((c, i) => ({
        index: i + 1,
        name: c.name,
        hex: c.hex,
        rgb: { r: c.r, g: c.g, b: c.b },
        hsl: c.hsl
      }))
    };
    downloadFile('colorcollage-palette.json', JSON.stringify(data, null, 2), 'application/json');
    showToast('Palette downloaded as JSON');
  }

  function exportCSS() {
    let css = ':root {\n';
    currentPalette.forEach((c, i) => {
      css += `  --color-${i + 1}: ${c.hex};\n`;
    });
    css += '}\n\n/* Color names */\n';
    currentPalette.forEach((c, i) => {
      css += `/* ${c.name}: ${c.hex} | rgb(${c.r}, ${c.g}, ${c.b}) | ${c.hsl} */\n`;
    });
    downloadFile('colorcollage-palette.css', css, 'text/css');
    showToast('Palette downloaded as CSS');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ── Poster Modal ──
  btnPoster.addEventListener('click', () => {
    renderPoster();
    posterModal.classList.remove('hidden');
  });

  document.getElementById('poster-modal-close').addEventListener('click', () => {
    posterModal.classList.add('hidden');
  });

  posterModal.addEventListener('click', (e) => {
    if (e.target === posterModal) posterModal.classList.add('hidden');
  });

  function renderPoster() {
    if (!currentPalette.length) return;
    const w = 800, h = 1200;
    posterCanvas.width = w;
    posterCanvas.height = h;
    const ctx = posterCanvas.getContext('2d');

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Title
    ctx.fillStyle = '#36454f';
    ctx.font = '600 42px Cormorant Garamond, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ColorCollage', w / 2, 80);
    ctx.font = '300 16px Inter, sans-serif';
    ctx.fillStyle = '#708090';
    ctx.fillText('Extracted Palette', w / 2, 110);

    const stripCount = currentPalette.length;
    const stripWidth = Math.floor((w - 80) / stripCount);
    const startX = 40;
    const stripY = 160;
    const stripH = h - 320;

    currentPalette.forEach((c, i) => {
      const x = startX + i * stripWidth;
      // Color strip
      ctx.fillStyle = c.hex;
      ctx.fillRect(x, stripY, stripWidth, stripH);

      // Border between strips
      if (i < stripCount - 1) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + stripWidth - 1, stripY, 2, stripH);
      }

      // Hex label on strip
      const lum = luminance(c);
      ctx.fillStyle = lum > 128 ? '#36454f' : '#ffffff';
      ctx.font = '500 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(x + stripWidth / 2, stripY + stripH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(c.hex, 0, 0);
      ctx.restore();
    });

    // Footer info
    ctx.fillStyle = '#708090';
    ctx.font = '300 13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Generated with ColorCollage — ${new Date().toLocaleDateString()}`, w / 2, h - 60);

    // Update download link
    posterDownload.href = posterCanvas.toDataURL('image/png');
  }

  // ── Keyboard Shortcuts ──
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      exportModal.classList.add('hidden');
      posterModal.classList.add('hidden');
    }
  });
})();
