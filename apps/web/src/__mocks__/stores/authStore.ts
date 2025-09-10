import { User } from '@/types/auth';

export interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
  clearError: () => void;
  hasRole: (role: string) => boolean;
  hasMinimumRole: (role: string) => boolean;
  refreshUser: () => Promise<void>;
}

const mockAuthStore: AuthStore = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  initialize: jest.fn(),
  login: jest.fn(),
  register: jest.fn(),
  logout: jest.fn(),
  updateUser: jest.fn(),
  setLoading: jest.fn(),
  clearError: jest.fn(),
  hasRole: jest.fn((role) => false),
  hasMinimumRole: jest.fn((role) => false),
  refreshUser: jest.fn(),
};

export const useAuthStore = jest.fn(() => mockAuthStore);

export default useAuthStore;
