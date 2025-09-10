export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: any;
}

// Mock axios instance
const mockApi = {
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  patch: jest.fn(),
  delete: jest.fn(),
  defaults: {
    baseURL: 'http://localhost:3001/api',
    headers: {
      common: {},
    },
  },
  interceptors: {
    request: {
      use: jest.fn(),
    },
    response: {
      use: jest.fn(),
    },
  },
};

export const apiGet = jest.fn().mockResolvedValue({ 
  data: { 
    success: true, 
    data: {} 
  } 
});

export const apiPost = jest.fn().mockResolvedValue({ 
  data: { 
    success: true, 
    data: {} 
  } 
});

export const apiPut = jest.fn().mockResolvedValue({ 
  data: { 
    success: true, 
    data: {} 
  } 
});

export const apiDelete = jest.fn().mockResolvedValue({ 
  data: { 
    success: true, 
    data: {} 
  } 
});

export const apiPatch = jest.fn().mockResolvedValue({ 
  data: { 
    success: true, 
    data: {} 
  } 
});

export default mockApi;
