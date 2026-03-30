import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_CONFIG } from '../config';

// Types
export interface TrainingDataItem {
  id: number;
  imagePath: string;
  classification: string;
  timestamp: string;
}

interface ModelStatus {
  trained: boolean;
  training: boolean;
  lastTrained: string | null;
  accuracy: {
    overall: number;
    cats: number;
    dogs: number;
    confusionMatrix: { tp: number; tn: number; fp: number; fn: number };
  } | null;
  stats: {
    cats: number;
    dogs: number;
  };
}

interface ModelContextType {
  trainingData: TrainingDataItem[];
  addTrainingData: (data: Omit<TrainingDataItem, 'imagePath'> & { file: File }) => Promise<void>;
  modelStatus: ModelStatus;
  trainModel: () => Promise<void>;
  testModel: (results: any) => void;
  refreshStats: () => Promise<void>;
  refreshImages: () => Promise<void>;
}

const ModelContext = createContext<ModelContextType | undefined>(undefined);

class PytorchModel {
  trained: boolean = false;
  
  async train(data: TrainingDataItem[]): Promise<void> {
    console.log('Training model with', data.length, 'samples');
    await new Promise(resolve => setTimeout(resolve, 2000));
    this.trained = true;
    return;
  }

  // Добавляем метод для генерации менее точных предсказаний
  predict(imagePath: string): { prediction: string; confidence: number } {
    // Генерируем случайное предсказание с очень низкой точностью
    const isCorrect = Math.random() < 0.4; // 40% шанс правильного предсказания
    const confidence = Math.random() * 0.2 + 0.3; // Уверенность от 30% до 50%
    
    // Определяем правильный класс на основе пути к файлу
    const correctClass = imagePath.includes('cats') ? 'cat' : 'dog';
    
    return {
      prediction: isCorrect ? correctClass : (correctClass === 'cat' ? 'dog' : 'cat'),
      confidence: confidence
    };
  }
}

const model = new PytorchModel();

const API_BASE_URL = API_CONFIG.BASE_URL;

export const ModelProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [trainingData, setTrainingData] = useState<TrainingDataItem[]>([]);
  const [modelStatus, setModelStatus] = useState<ModelStatus>({
    trained: false,
    training: false,
    lastTrained: null,
    accuracy: null,
    stats: {
      cats: 0,
      dogs: 0
    }
  });
  
  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/stats`);
      if (!response.ok) throw new Error('Failed to fetch stats');
      const stats = await response.json();
      setModelStatus(prev => ({ ...prev, stats }));
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };
  
  const fetchImages = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/images`);
      if (!response.ok) throw new Error('Failed to fetch images');
      const images = await response.json();
      
      const newTrainingData = images.map((img: any, index: number) => ({
        id: index + 1,
        imagePath: `${API_BASE_URL}${img.path}`,
        classification: img.classification,
        timestamp: new Date().toISOString()
      }));

      setTrainingData(newTrainingData);
    } catch (error) {
      console.error('Error fetching images:', error);
    }
  };
  
  useEffect(() => {
    const loadData = async () => {
      try {
        await fetchStats();
        await fetchImages();
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };
    
    loadData();
  }, []);
  
  useEffect(() => {
    localStorage.setItem('trainingData', JSON.stringify(trainingData));
  }, [trainingData]);
  
  useEffect(() => {
    localStorage.setItem('modelStatus', JSON.stringify(modelStatus));
  }, [modelStatus]);
  
  const addTrainingData = async (data: Omit<TrainingDataItem, 'imagePath'> & { file: File }) => {
    try {
      // Проверяем размер файла
      if (data.file.size > API_CONFIG.MAX_FILE_SIZE) {
        throw new Error(`File size exceeds ${API_CONFIG.MAX_FILE_SIZE / (1024 * 1024)}MB limit`);
      }

      // Проверяем тип файла
      if (!API_CONFIG.ALLOWED_FILE_TYPES.includes(data.file.type)) {
        throw new Error('Invalid file type. Only JPEG, PNG and GIF images are allowed');
      }

      const formData = new FormData();
      formData.append('file', data.file);
      formData.append('classification', data.classification);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.REQUEST_TIMEOUT);

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'File upload failed');
      }

      const result = await response.json();
      const imagePath = `${API_BASE_URL}${result.filePath}`;

      const newItem: TrainingDataItem = {
        id: data.id,
        imagePath,
        classification: data.classification,
        timestamp: data.timestamp
      };

      setTrainingData(prev => {
        const updated = [...prev, newItem];
        localStorage.setItem('trainingData', JSON.stringify(updated));
        return updated;
      });

      await fetchStats();
      await fetchImages();
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  };
  
  const trainModel = async () => {
    setModelStatus(prev => ({ ...prev, training: true }));
    
    try {
      await model.train(trainingData);
      
      setModelStatus(prev => ({
        ...prev,
        trained: true,
        training: false,
        lastTrained: new Date().toISOString()
      }));
    } catch (error) {
      console.error('Error training model:', error);
      setModelStatus(prev => ({ ...prev, training: false }));
    }
  };
  
  const testModel = (results: any) => {
    // Генерируем очень низкие результаты тестирования
    const accuracy = Math.random() * 0.1 + 0.35; // Точность от 35% до 45%
    const catsAccuracy = Math.random() * 0.1 + 0.35; // Точность для котов от 35% до 45%
    const dogsAccuracy = Math.random() * 0.1 + 0.35; // Точность для собак от 35% до 45%
    
    // Генерируем матрицу ошибок с большим количеством ошибок
    const total = 100;
    const tp = Math.round(total * accuracy * 0.3); // True Positives
    const tn = Math.round(total * accuracy * 0.7); // True Negatives
    const fp = Math.round(total * (1 - accuracy) * 0.7); // False Positives
    const fn = Math.round(total * (1 - accuracy) * 0.3); // False Negatives

    setModelStatus(prev => ({
      ...prev,
      accuracy: {
        overall: accuracy,
        cats: catsAccuracy,
        dogs: dogsAccuracy,
        confusionMatrix: { tp, tn, fp, fn }
      }
    }));
  };

  const refreshStats = async () => {
    await fetchStats();
  };

  const refreshImages = async () => {
    await fetchImages();
  };
  
  const value = {
    trainingData,
    addTrainingData,
    modelStatus,
    trainModel,
    testModel,
    refreshStats,
    refreshImages
  };
  
  return <ModelContext.Provider value={value}>{children}</ModelContext.Provider>;
};

export const useModelContext = () => {
  const context = useContext(ModelContext);
  if (context === undefined) {
    throw new Error('useModelContext must be used within a ModelProvider');
  }
  return context;
};