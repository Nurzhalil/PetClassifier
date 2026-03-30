import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useModelContext } from '../contexts/ModelContext';
import { Upload, RefreshCw } from 'lucide-react';
import { API_CONFIG } from '../config';
import { TrainingDataItem } from '../contexts/ModelContext';

const UserDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { addTrainingData, modelStatus, refreshStats, refreshImages, trainingData } = useModelContext();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [classification, setClassification] = useState<'cat' | 'dog'>('cat');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    refreshStats();
    refreshImages();
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > API_CONFIG.MAX_FILE_SIZE) {
      setError(`File size exceeds ${API_CONFIG.MAX_FILE_SIZE / (1024 * 1024)}MB limit`);
      return;
    }

    if (!API_CONFIG.ALLOWED_FILE_TYPES.includes(file.type)) {
      setError('Invalid file type. Only JPEG, PNG and GIF images are allowed');
      return;
    }

    setSelectedFile(file);
    setError(null);
    setSuccess(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRefreshStats = async () => {
    setIsRefreshing(true);
    try {
      await refreshStats();
      await refreshImages();
    } catch (error) {
      console.error('Error refreshing stats:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedFile || !currentUser) return;

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await addTrainingData({
        id: Date.now(),
        userId: currentUser.id,
        file: selectedFile,
        classification,
        timestamp: new Date().toISOString()
      });

      setSuccess('Image uploaded successfully!');
      setSelectedFile(null);
      setPreview(null);
      setClassification('cat');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to upload image');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold mb-6">Upload Training Data</h2>
          
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Training Data Statistics</h3>
              <button
                onClick={handleRefreshStats}
                disabled={isRefreshing}
                className="flex items-center px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh Stats
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-100 p-4 rounded">
                <p className="text-gray-600">Cats</p>
                <p className="text-2xl font-bold">{modelStatus.stats.cats}</p>
              </div>
              <div className="bg-gray-100 p-4 rounded">
                <p className="text-gray-600">Dogs</p>
                <p className="text-2xl font-bold">{modelStatus.stats.dogs}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Image
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label
                      htmlFor="file-upload"
                      className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
                    >
                      <span>Upload a file</span>
                      <input
                        id="file-upload"
                        name="file-upload"
                        type="file"
                        className="sr-only"
                        accept="image/*"
                        onChange={handleFileChange}
                      />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-gray-500">
                    PNG, JPG, GIF up to {API_CONFIG.MAX_FILE_SIZE / (1024 * 1024)}MB
                  </p>
                </div>
              </div>
            </div>

            {preview && (
              <div className="mt-4">
                <img
                  src={preview}
                  alt="Preview"
                  className="max-w-xs mx-auto rounded-lg shadow-md"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Classification
              </label>
              <select
                value={classification}
                onChange={(e) => setClassification(e.target.value as 'cat' | 'dog')}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
              >
                <option value="cat">Cat</option>
                <option value="dog">Dog</option>
              </select>
            </div>

            {error && (
              <div className="bg-red-50 border-l-4 border-red-400 p-4">
                <div className="flex">
                  <div className="ml-3">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {success && (
              <div className="bg-green-50 border-l-4 border-green-400 p-4">
                <div className="flex">
                  <div className="ml-3">
                    <p className="text-sm text-green-700">{success}</p>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedFile || isSubmitting}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {isSubmitting ? 'Uploading...' : 'Upload Image'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-6">All Training Images</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {trainingData?.map((item: TrainingDataItem) => (
              <div key={item.id} className="relative">
                <img
                  src={item.imagePath}
                  alt={`${item.classification} image`}
                  className="w-full h-48 object-cover rounded-lg"
                />
                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white p-2 rounded-b-lg">
                  <p className="text-sm capitalize">{item.classification}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard; 