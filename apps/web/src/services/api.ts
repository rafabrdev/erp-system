import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';
import { toast } from 'sonner';

// Define tipos para as respostas da API
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  errors?: Record<string, any>;
}

export interface ApiError {
  success: false;
  error: string;
  message?: string;
  statusCode?: number;
}

// Configuração base do Axios
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Importante para cookies
});

// Token management
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: AxiosError) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  
  failedQueue = [];
};

// Request interceptor - adiciona token JWT
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('accessToken');
    
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle token refresh and errors
api.interceptors.response.use(
  (response) => {
    // Verifica se há um novo token no header da resposta
    const newToken = response.headers['x-new-token'];
    if (newToken) {
      localStorage.setItem('accessToken', newToken);
    }
    
    return response;
  },
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Handle 401 Unauthorized - Token expirado ou inválido
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Se já está refreshing, adiciona à fila
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${token}`;
          }
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = Cookies.get('refreshToken');
      
      if (!refreshToken) {
        // Não há refresh token, redireciona para login
        processQueue(error, null);
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        const response = await api.post<ApiResponse<{
          accessToken: string;
          user: any;
        }>>('/auth/refresh', {
          refreshToken,
        });

        const { accessToken } = response.data.data!;
        
        localStorage.setItem('accessToken', accessToken);
        
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        
        processQueue(null, accessToken);
        
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh falhou, limpa tokens e redireciona
        processQueue(refreshError as AxiosError, null);
        
        localStorage.removeItem('accessToken');
        Cookies.remove('refreshToken');
        
        // Redireciona para login
        window.location.href = '/login';
        
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Handle 403 Forbidden - Sem permissão
    if (error.response?.status === 403) {
      toast.error('Você não tem permissão para realizar esta ação');
    }

    // Handle 429 Too Many Requests - Rate limiting
    if (error.response?.status === 429) {
      const retryAfter = error.response.data?.message || 'Por favor, aguarde alguns minutos';
      toast.error(retryAfter);
    }

    // Handle 500 Internal Server Error
    if (error.response?.status === 500) {
      toast.error('Erro no servidor. Por favor, tente novamente mais tarde.');
    }

    // Handle network errors
    if (!error.response) {
      toast.error('Erro de conexão. Verifique sua internet.');
    }

    return Promise.reject(error);
  }
);

// Helper functions para métodos HTTP
export const apiGet = <T = any>(url: string, config?: any) => 
  api.get<ApiResponse<T>>(url, config);

export const apiPost = <T = any>(url: string, data?: any, config?: any) => 
  api.post<ApiResponse<T>>(url, data, config);

export const apiPut = <T = any>(url: string, data?: any, config?: any) => 
  api.put<ApiResponse<T>>(url, data, config);

export const apiPatch = <T = any>(url: string, data?: any, config?: any) => 
  api.patch<ApiResponse<T>>(url, data, config);

export const apiDelete = <T = any>(url: string, config?: any) => 
  api.delete<ApiResponse<T>>(url, config);

// Função para upload de arquivos
export const apiUpload = <T = any>(url: string, formData: FormData, onProgress?: (progress: number) => void) => {
  return api.post<ApiResponse<T>>(url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(progress);
      }
    },
  });
};

// Função para download de arquivos
export const apiDownload = async (url: string, filename: string) => {
  try {
    const response = await api.get(url, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data]);
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(link.href);
  } catch (error) {
    toast.error('Erro ao fazer download do arquivo');
    throw error;
  }
};

export default api;
