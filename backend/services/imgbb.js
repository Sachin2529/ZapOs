import { config } from '../lib/config';

/**
 * ImgBB Upload Service
 * Uploads images to ImgBB and returns hosted URL
 */
export const imgbbService = {
  /**
   * Upload image to ImgBB
   * @param {string} imageInput - Base64 string, Data URI, or Blob URL
   * @returns {Promise<string>} Hosted image URL
   */
  async uploadImage(imageInput) {
    if (!config.imgbb.apiKey) {
      throw new Error('ImgBB API Key is missing. Please configure VITE_IMGBB_API_KEY.');
    }

    let base64Data = '';

    try {
      // Convert blob URLs or data URIs to base64
      if (imageInput.startsWith('blob:') || imageInput.startsWith('http')) {
        const response = await fetch(imageInput);
        const blob = await response.blob();
        base64Data = await this.blobToBase64(blob);
      } else {
        // Strip data URI prefix if present
        base64Data = imageInput.replace(/^data:image\/\w+;base64,/, '');
      }
    } catch (e) {
      console.error("Failed to process image for upload", e);
      throw new Error("Failed to process image. Please try again.");
    }

    // Upload to ImgBB
    const formData = new FormData();
    formData.append('key', config.imgbb.apiKey);
    formData.append('image', base64Data);
    formData.append('expiration', '60'); // 60 seconds expiration

    try {
      const response = await fetch(config.imgbb.uploadUrl, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`ImgBB upload failed: ${response.status} ${errorData.error?.message || ''}`);
      }

      const data = await response.json();

      if (!data.success || !data.data || !data.data.url) {
        throw new Error('Invalid response from ImgBB.');
      }

      return data.data.url; // Return the hosted image URL
    } catch (error) {
      console.error('ImgBB Upload Error:', error);
      throw error;
    }
  },

  blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const base64String = reader.result.replace('data:', '').replace(/^.+,/, '');
        resolve(base64String);
      };
      reader.readAsDataURL(blob);
    });
  },
};
