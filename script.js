class SteganographyApp {
    constructor() {
        this.currentMode = null; // 'encode' or 'decode'
        this.currentImage = null;
        this.originalWidth = 0;
        this.originalHeight = 0;
        this.encodedImageData = null;

        this.initializeElements();
        this.attachEventListeners();
        this.initializeDragAndDrop();
    }

    initializeElements() {
        // Upload elements
        this.uploadArea = document.getElementById('upload-area');
        this.imageUpload = document.getElementById('image-upload');
        this.uploadPreview = document.getElementById('upload-preview');
        this.previewCanvas = document.getElementById('preview-canvas');
        this.imageInfo = document.getElementById('image-info');
        this.continueBtn = document.getElementById('continue-btn');

        // Process elements
        this.encodeCanvas = document.getElementById('encode-canvas');
        this.decodeCanvas = document.getElementById('decode-canvas');
        this.secretText = document.getElementById('secret-text');
        this.charCount = document.getElementById('char-count');
        this.encodeBtn = document.getElementById('encode-btn');
        this.decodeBtn = document.getElementById('decode-btn');
        
        // Result elements
        this.encodeResult = document.getElementById('encode-result');
        this.decodeResult = document.getElementById('decode-result');
        this.encodedResultCanvas = document.getElementById('encoded-result-canvas');
        this.extractedText = document.getElementById('extracted-text');
        this.downloadBtn = document.getElementById('download-encoded');
        this.copyBtn = document.getElementById('copy-text');

        // Get canvas contexts
        if (this.previewCanvas) this.previewCtx = this.previewCanvas.getContext('2d');
        if (this.encodeCanvas) this.encodeCtx = this.encodeCanvas.getContext('2d');
        if (this.decodeCanvas) this.decodeCtx = this.decodeCanvas.getContext('2d');
        if (this.encodedResultCanvas) this.encodedResultCtx = this.encodedResultCanvas.getContext('2d');
    }

    attachEventListeners() {
        // Upload listeners
        if (this.uploadArea) this.uploadArea.addEventListener('click', () => this.imageUpload.click());
        if (this.imageUpload) this.imageUpload.addEventListener('change', (e) => this.handleImageUpload(e));
        if (this.continueBtn) this.continueBtn.addEventListener('click', () => this.proceedToProcess());

        // Process listeners
        if (this.encodeBtn) this.encodeBtn.addEventListener('click', () => this.encodeText());
        if (this.decodeBtn) this.decodeBtn.addEventListener('click', () => this.decodeText());
        if (this.downloadBtn) this.downloadBtn.addEventListener('click', () => this.downloadImage());
        if (this.copyBtn) this.copyBtn.addEventListener('click', () => this.copyExtractedText());

        // Text input listeners
        if (this.secretText) {
            this.secretText.addEventListener('input', () => this.updateCharCount());
        }

        // Change image button
        const changeBtns = document.querySelectorAll('.change-btn');
        changeBtns.forEach(btn => {
            btn.addEventListener('click', () => this.changeImage());
        });
    }

    initializeDragAndDrop() {
        if (!this.uploadArea) return;

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            this.uploadArea.addEventListener(eventName, this.preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            this.uploadArea.addEventListener(eventName, () => {
                this.uploadArea.classList.add('dragover');
            });
        });

        ['dragleave', 'drop'].forEach(eventName => {
            this.uploadArea.addEventListener(eventName, () => {
                this.uploadArea.classList.remove('dragover');
            });
        });

        this.uploadArea.addEventListener('drop', (e) => {
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.processImageFile(files[0]);
            }
        });
    }

    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    handleImageUpload(event) {
        const file = event.target.files[0];
        if (file) {
            this.processImageFile(file);
        }
    }

    processImageFile(file) {
        if (!this.isValidImageFile(file)) {
            this.showToast('Please select a valid image file (PNG, JPEG, JPG, GIF)', 'error');
            return;
        }

        this.showLoading('Loading image...');

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.currentImage = img;
                this.originalWidth = img.naturalWidth;
                this.originalHeight = img.naturalHeight;
                this.displayImagePreview(img);
                this.hideLoading();
            };
            img.onerror = () => {
                this.hideLoading();
                this.showToast('Error loading image. Please try another file.', 'error');
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    isValidImageFile(file) {
        const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif'];
        return validTypes.includes(file.type);
    }

    displayImagePreview(img) {
        if (!this.previewCanvas) return;

        // Calculate display size
        const maxWidth = 400;
        const maxHeight = 250;
        const scale = Math.min(maxWidth / img.naturalWidth, maxHeight / img.naturalHeight, 1);
        
        const displayWidth = img.naturalWidth * scale;
        const displayHeight = img.naturalHeight * scale;

        // Set canvas size and draw image
        this.previewCanvas.width = displayWidth;
        this.previewCanvas.height = displayHeight;
        this.previewCtx.drawImage(img, 0, 0, displayWidth, displayHeight);

        // Update image info
        const fileSize = (img.src.length * 0.75 / 1024).toFixed(1); // Approximate file size
        if (this.imageInfo) {
            this.imageInfo.textContent = `${img.naturalWidth} × ${img.naturalHeight} pixels (≈${fileSize} KB)`;
        }

        // Show preview section
        if (this.uploadPreview) {
            this.uploadPreview.classList.add('show');
        }
        if (this.continueBtn) {
            this.continueBtn.style.display = 'block';
        }
    }

    changeImage() {
        if (this.uploadPreview) this.uploadPreview.classList.remove('show');
        if (this.continueBtn) this.continueBtn.style.display = 'none';
        if (this.imageUpload) this.imageUpload.value = '';
        this.currentImage = null;
    }

    proceedToProcess() {
        if (!this.currentImage) {
            this.showToast('Please select an image first', 'error');
            return;
        }

        showPage('process-page');
        this.setupProcessPage();
    }

    setupProcessPage() {
        const encodeSection = document.getElementById('encode-section');
        const decodeSection = document.getElementById('decode-section');
        
        if (this.currentMode === 'encode') {
            if (encodeSection) encodeSection.style.display = 'block';
            if (decodeSection) decodeSection.style.display = 'none';
            this.displayImageInCanvas(this.currentImage, this.encodeCanvas, this.encodeCtx);
            const processTitle = document.getElementById('process-title');
            if (processTitle) processTitle.textContent = 'Hide Text in Image';
        } else {
            if (encodeSection) encodeSection.style.display = 'none';
            if (decodeSection) decodeSection.style.display = 'block';
            this.displayImageInCanvas(this.currentImage, this.decodeCanvas, this.decodeCtx);
            const processTitle = document.getElementById('process-title');
            if (processTitle) processTitle.textContent = 'Extract Hidden Text';
        }
    }

    displayImageInCanvas(img, canvas, ctx) {
        if (!canvas || !ctx) return;

        const maxWidth = 400;
        const maxHeight = 300;
        const scale = Math.min(maxWidth / img.naturalWidth, maxHeight / img.naturalHeight, 1);
        
        const displayWidth = img.naturalWidth * scale;
        const displayHeight = img.naturalHeight * scale;

        canvas.width = displayWidth;
        canvas.height = displayHeight;
        
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, displayWidth, displayHeight);
    }

    updateCharCount() {
        if (!this.secretText || !this.charCount) return;

        const count = this.secretText.value.length;
        this.charCount.textContent = count;
        
        if (count > 4500) {
            this.charCount.style.color = '#dc3545';
        } else if (count > 4000) {
            this.charCount.style.color = '#ffc107';
        } else {
            this.charCount.style.color = '#6c757d';
        }
    }

    encodeText() {
        const text = this.secretText ? this.secretText.value.trim() : '';
        if (!text) {
            this.showToast('Please enter some text to hide', 'error');
            return;
        }

        if (!this.currentImage) {
            this.showToast('Image not found. Please start over.', 'error');
            return;
        }

        this.showLoading('Hiding text in image...');

        try {
            setTimeout(() => {
                this.hideTextInImage(text);
                this.showEncodeResult();
                this.hideLoading();
                this.showToast('Text successfully hidden in image!', 'success');
            }, 500); // Small delay for better UX
        } catch (error) {
            this.hideLoading();
            this.showToast('Error hiding text: ' + error.message, 'error');
        }
    }

    hideTextInImage(text) {
        // Create full resolution canvas for encoding
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = this.originalWidth;
        canvas.height = this.originalHeight;
        
        // Draw original image at full resolution
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.currentImage, 0, 0);

        // Get image data
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Convert text to binary with end marker
        const textWithMarker = text + '\0';
        let binaryText = '';
        for (let i = 0; i < textWithMarker.length; i++) {
            binaryText += textWithMarker.charCodeAt(i).toString(2).padStart(8, '0');
        }

        // Check capacity
        if (binaryText.length > data.length / 4) {
            throw new Error(`Text is too long! Maximum capacity: ${Math.floor(data.length / 32)} characters approximately.`);
        }

        // Hide binary text in LSBs of red channel
        for (let i = 0; i < binaryText.length; i++) {
            const pixelIndex = i * 4;
            const bit = parseInt(binaryText[i]);
            data[pixelIndex] = (data[pixelIndex] & 0xFE) | bit;
        }

        // Put modified image data back
        ctx.putImageData(imageData, 0, 0);
        
        // Store the encoded image data
        this.encodedImageData = canvas.toDataURL('image/png', 1.0);
    }

    showEncodeResult() {
        if (!this.encodedImageData) return;

        // Create and display result preview
        const img = new Image();
        img.onload = () => {
            this.displayImageInCanvas(img, this.encodedResultCanvas, this.encodedResultCtx);
            if (this.encodeResult) {
                this.encodeResult.classList.add('show');
            }
        };
        img.src = this.encodedImageData;
    }

    decodeText() {
        if (!this.currentImage) {
            this.showToast('Image not found. Please start over.', 'error');
            return;
        }

        this.showLoading('Extracting hidden text...');

        try {
            setTimeout(() => {
                const extractedText = this.extractTextFromImage();
                this.showDecodeResult(extractedText);
                this.hideLoading();
            }, 500);
        } catch (error) {
            this.hideLoading();
            this.showToast('Error extracting text: ' + error.message, 'error');
        }
    }

    extractTextFromImage() {
        // Create temporary canvas at full resolution
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = this.originalWidth;
        canvas.height = this.originalHeight;
        
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.currentImage, 0, 0);
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        let text = '';
        let charBinary = '';

        for (let i = 0; i < data.length / 4; i++) {
            const pixelIndex = i * 4;
            const bit = data[pixelIndex] & 1;
            
            charBinary += bit;

            if (charBinary.length === 8) {
                const charCode = parseInt(charBinary, 2);
                const char = String.fromCharCode(charCode);
                
                if (char === '\0') break;
                
                text += char;
                charBinary = '';

                if (text.length > 10000) {
                    throw new Error('Text extraction limit exceeded - no valid message found');
                }
            }
        }

        if (!text.trim()) {
            throw new Error('No hidden text found in this image');
        }

        return text;
    }

    showDecodeResult(text) {
        if (this.extractedText) {
            this.extractedText.value = text;
        }
        if (this.decodeResult) {
            this.decodeResult.classList.add('show');
        }
        this.showToast('Hidden text successfully extracted!', 'success');
    }

    downloadImage() {
        if (!this.encodedImageData) {
            this.showToast('No encoded image to download', 'error');
            return;
        }

        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const link = document.createElement('a');
        link.download = `steganography_${timestamp}.png`;
        link.href = this.encodedImageData;
        
        this.showToast(`High-quality image downloaded (${this.originalWidth}×${this.originalHeight}px)`, 'success');
        link.click();
    }

    copyExtractedText() {
        if (this.extractedText && this.extractedText.value) {
            navigator.clipboard.writeText(this.extractedText.value).then(() => {
                this.showToast('Text copied to clipboard!', 'success');
            });
        }
    }

    showLoading(message) {
        const overlay = document.getElementById('loading-overlay');
        const loadingText = document.getElementById('loading-text');
        if (loadingText) loadingText.textContent = message;
        if (overlay) overlay.classList.add('show');
    }

    hideLoading() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) overlay.classList.remove('show');
    }

    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Page management functions
function showPage(pageId, mode = null) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Show target page
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // Set mode for upload page
    if (pageId === 'upload-page' && mode && window.stegApp) {
        window.stegApp.currentMode = mode;
        const title = mode === 'encode' ? 'Upload Image to Hide Text' : 'Upload Image to Extract Text';
        const uploadTitle = document.getElementById('upload-title');
        if (uploadTitle) {
            uploadTitle.textContent = title;
        }
    }
    
    // Reset sections when going to process page
    if (pageId === 'process-page') {
        const encodeResult = document.getElementById('encode-result');
        const decodeResult = document.getElementById('decode-result');
        if (encodeResult) encodeResult.classList.remove('show');
        if (decodeResult) decodeResult.classList.remove('show');
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.stegApp = new SteganographyApp();
    
    // Add CSS animation for slideOut
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideOut {
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
});