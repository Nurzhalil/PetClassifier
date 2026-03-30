import React, { useState, useRef, useEffect } from 'react';
import { useModelContext } from '../contexts/ModelContext';
import { Cat, Dog, Upload, Image as ImageIcon, RefreshCw } from 'lucide-react';

const UserDashboard: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [classification, setClassification] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { addTrainingData, modelStatus, refreshStats } = useModelContext();

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setError('Размер файла должен быть менее 10MB');
        return;
      }
      setSelectedFile(file);
      setClassification(null);
      setSubmitSuccess(false);
      setError(null);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError(null);
    }
  };
  
  const handleClassification = (type: string) => {
    setClassification(type);
  };

  const handleRefreshStats = async () => {
    setIsRefreshing(true);
    try {
      await refreshStats();
    } catch (error) {
      console.error('Error refreshing stats:', error);
    } finally {
      setIsRefreshing(false);
    }
  };
  
  const handleSubmit = async () => {
    if (selectedFile && classification) {
      setIsSubmitting(true);
      setError(null);
      
      try {
        await addTrainingData({
          id: Date.now(),
          file: selectedFile,
          classification,
          timestamp: new Date().toISOString()
        });
        
        setSelectedFile(null);
        setPreviewUrl(null);
        setClassification(null);
        setSubmitSuccess(true);
        
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }

        await refreshStats();
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Failed to upload image. Please try again.');
        console.error('Upload error:', error);
      } finally {
        setIsSubmitting(false);
      }
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-4xl mx-auto pt-16 pb-10 px-4 sm:px-6">
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-800 mb-2">Загрузка и классификация</h1>
                <p className="text-gray-600">
                  Помогите обучить нашу модель, загружая и классифицируя изображения домашних животных
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <div className="text-sm text-gray-600">Статистика обучающих данных</div>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center">
                      <Cat className="h-4 w-4 text-purple-500 mr-1" />
                      <span className="font-medium">{modelStatus.stats.cats}</span>
                    </div>
                    <div className="flex items-center">
                      <Dog className="h-4 w-4 text-blue-500 mr-1" />
                      <span className="font-medium">{modelStatus.stats.dogs}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleRefreshStats}
                  disabled={isRefreshing}
                  className="p-2 text-gray-600 hover:text-gray-900 disabled:opacity-50"
                  title="Обновить статистику"
                >
                  <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
            
            <div className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md">
                  {error}
                </div>
              )}
              
              {submitSuccess && (
                <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-md">
                  Изображение успешно загружено!
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Загрузите изображение
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-md p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50"
                     onClick={() => fileInputRef.current?.click()}>
                  {!previewUrl ? (
                    <>
                      <Upload className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="mt-2 text-center">
                        <p className="text-sm text-gray-600">
                          Нажмите для загрузки или перетащите файл
                        </p>
                        <p className="text-xs text-gray-500">
                          PNG, JPG, GIF до 10MB
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="relative w-full">
                      <img 
                        src={previewUrl} 
                        alt="Предпросмотр" 
                        className="mx-auto max-h-60 object-contain"
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                          setPreviewUrl(null);
                          setError(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                          }
                        }}
                        className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  )}
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleFileChange}
                  />
                </div>
              </div>
              
              {previewUrl && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Что изображено на фото?
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => handleClassification('cat')}
                      className={`p-4 flex items-center justify-center border rounded-md ${
                        classification === 'cat' 
                          ? 'border-purple-500 bg-purple-50 text-purple-700' 
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <Cat className="h-6 w-6 mr-2" />
                      <span className="font-medium">Кошка</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClassification('dog')}
                      className={`p-4 flex items-center justify-center border rounded-md ${
                        classification === 'dog' 
                          ? 'border-blue-500 bg-blue-50 text-blue-700' 
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <Dog className="h-6 w-6 mr-2" />
                      <span className="font-medium">Собака</span>
                    </button>
                  </div>
                </div>
              )}
              
              {previewUrl && classification && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className={`px-6 py-2 rounded-md font-medium flex items-center justify-center transition-all duration-200 ${
                      isSubmitting 
                        ? 'bg-gray-400 text-white cursor-not-allowed' 
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isSubmitting ? 'Загрузка...' : 'Загрузить и классифицировать'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default UserDashboard;