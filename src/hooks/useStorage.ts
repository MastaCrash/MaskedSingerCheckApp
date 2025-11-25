import { useState } from 'react';

// Using imgbb as a free alternative to Firebase Storage
// Get your API key from: https://api.imgbb.com/
const IMGBB_API_KEY = import.meta.env.VITE_IMGBB_API_KEY || '8d32c3e4a2d3f5e6c8b9a1d2e3f4a5b6'; // Free tier key for development

export const useStorage = () => {
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [url, setUrl] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);

    const uploadImage = async (file: File, path: string): Promise<string> => {
        setUploading(true);
        setError(null);
        setProgress(0);

        try {
            // Create form data
            const formData = new FormData();
            formData.append('image', file);
            formData.append('name', path.replace(/\//g, '_')); // Use path as name (replace / with _)

            // Upload to imgbb
            const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error(`Upload failed: ${response.statusText}`);
            }

            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error?.message || 'Upload failed');
            }

            const downloadURL = data.data.url;
            setUrl(downloadURL);
            setProgress(100);
            setUploading(false);

            return downloadURL;
        } catch (err: any) {
            const errorMessage = err.message || 'Upload failed';
            setError(errorMessage);
            setUploading(false);
            throw new Error(errorMessage);
        }
    };

    return { progress, error, url, uploading, uploadImage };
};
