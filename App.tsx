import React, { useState, useCallback, useEffect } from 'react';
import { editImageWithGemini } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import { UploadIcon, SparklesIcon, AlertTriangleIcon, WifiOffIcon } from './components/Icons';
import Spinner from './components/Spinner';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<{ base64: string; mimeType: string; } | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>("show the image from low angle and don't change of the picture human in the image");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  const handleImageUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please upload a valid image file.');
        return;
      }
      setError(null);
      setGeneratedImage(null);
      try {
        const base64 = await fileToBase64(file);
        setOriginalImage({ base64: base64.split(',')[1], mimeType: file.type });
      } catch (err) {
        setError('Failed to read image file.');
        console.error(err);
      }
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!isOnline) {
      setError('An internet connection is required to generate images.');
      return;
    }
    if (!originalImage) {
      setError('Please upload an image first.');
      return;
    }
    if (!prompt) {
        setError('Please enter a prompt.');
        return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const newImageBase64 = await editImageWithGemini(originalImage.base64, originalImage.mimeType, prompt);
      if (newImageBase64) {
        setGeneratedImage(`data:image/png;base64,${newImageBase64}`);
      } else {
        setError('The AI could not generate an image. Please try again or with a different prompt.');
      }
    } catch (err) {
      console.error('Error generating image:', err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to generate image. ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, prompt, isOnline]);
  
  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <div className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            AI Image Angle Adjuster
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Change the perspective of your photos with the power of Gemini.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-8">
          {/* Controls */}
          <div className="lg:col-span-4 bg-gray-800/50 rounded-2xl p-6 shadow-2xl border border-gray-700 backdrop-blur-sm">
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">1. Upload Image</label>
                <label htmlFor="file-upload" className="group cursor-pointer flex justify-center w-full px-6 py-10 border-2 border-dashed border-gray-600 hover:border-purple-400 rounded-lg transition-colors">
                  <div className="text-center">
                    <UploadIcon className="mx-auto h-12 w-12 text-gray-500 group-hover:text-purple-400 transition-colors" />
                    <p className="mt-2 text-sm text-gray-400">
                      <span className="font-semibold text-purple-400">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-gray-500">PNG, JPG, WEBP, etc.</p>
                  </div>
                  <input id="file-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageUpload} />
                </label>
              </div>

              <div>
                <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-2">2. Edit Instruction</label>
                <textarea
                  id="prompt"
                  rows={3}
                  className="w-full bg-gray-900/70 border border-gray-600 rounded-lg p-3 text-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., make it a low angle shot"
                />
              </div>

              <button
                onClick={handleGenerate}
                disabled={isLoading || !originalImage || !isOnline}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 shadow-lg disabled:shadow-none"
              >
                {isLoading ? (
                  <>
                    <Spinner />
                    Generating...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="h-5 w-5" />
                    Generate New Angle
                  </>
                )}
              </button>

              {!isOnline && (
                <div className="bg-yellow-900/50 border border-yellow-500 text-yellow-300 p-3 rounded-lg flex items-start gap-3">
                  <WifiOffIcon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                  <p className="text-sm">You are offline. Internet connection is required to generate images.</p>
                </div>
              )}

              {error && (
                <div className="bg-red-900/50 border border-red-500 text-red-300 p-3 rounded-lg flex items-start gap-3">
                  <AlertTriangleIcon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                  <p className="text-sm">{error}</p>
                </div>
              )}
            </div>
          </div>

          {/* Image Display */}
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            <div className="flex flex-col">
              <h2 className="text-xl font-bold mb-4 text-center">Original Image</h2>
              <div className="aspect-square bg-gray-800/50 rounded-2xl flex items-center justify-center border border-gray-700 overflow-hidden">
                {originalImage ? (
                  <img src={`data:${originalImage.mimeType};base64,${originalImage.base64}`} alt="Original" className="object-contain w-full h-full" />
                ) : (
                  <p className="text-gray-500">Upload an image to begin</p>
                )}
              </div>
            </div>
            <div className="flex flex-col">
              <h2 className="text-xl font-bold mb-4 text-center">Generated Image</h2>
              <div className="aspect-square bg-gray-800/50 rounded-2xl flex items-center justify-center border border-gray-700 overflow-hidden relative">
                {isLoading ? (
                  <div className="flex flex-col items-center gap-4">
                    <Spinner className="h-12 w-12" />
                    <p className="text-gray-400">AI is working its magic...</p>
                  </div>
                ) : generatedImage ? (
                  <img src={generatedImage} alt="Generated" className="object-contain w-full h-full" />
                ) : (
                  <p className="text-gray-500">Your edited image will appear here</p>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;