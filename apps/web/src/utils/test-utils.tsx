import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import userEvent from '@testing-library/user-event';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';

// Mock auth store for testing
interface MockAuthState {
  user?: any;
  token?: string;
  isAuthenticated?: boolean;
  emailVerified?: boolean;
}

const createMockAuthStore = (initialState: MockAuthState = {}) => {
  let state = {
    user: null,
    token: null,
    isAuthenticated: false,
    emailVerified: false,
    ...initialState,
  };

  return {
    getState: () => state,
    setState: (newState: Partial<MockAuthState>) => {
      state = { ...state, ...newState };
    },
    subscribe: () => () => {},
  };
};

// Custom render options
interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  // Route to render
  initialRoute?: string;
  // Routes configuration
  routes?: Array<{ path: string; element: React.ReactElement }>;
  // Auth state for tests
  authState?: MockAuthState;
  // Query client options
  queryClientOptions?: any;
}

// All the providers for tests
const AllTheProviders = ({
  children,
  initialRoute = '/',
  routes = [],
  authState = {},
}: {
  children: React.ReactNode;
  initialRoute?: string;
  routes?: Array<{ path: string; element: React.ReactElement }>;
  authState?: MockAuthState;
}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
        staleTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });

  // Mock useAuth hook implementation
  React.useEffect(() => {
    const mockStore = createMockAuthStore(authState);
    // @ts-ignore - Mocking the store for tests
    window.__authStore = mockStore;
  }, [authState]);

  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <TooltipProvider>
          {routes.length > 0 ? (
            <Routes>
              {routes.map((route) => (
                <Route key={route.path} path={route.path} element={route.element} />
              ))}
              <Route path="*" element={children} />
            </Routes>
          ) : (
            children
          )}
          <Toaster />
        </TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

// Custom render function
const customRender = (
  ui: ReactElement,
  {
    initialRoute = '/',
    routes = [],
    authState = {},
    queryClientOptions = {},
    ...renderOptions
  }: CustomRenderOptions = {}
) => {
  const user = userEvent.setup();

  return {
    user,
    ...render(ui, {
      wrapper: ({ children }) => (
        <AllTheProviders
          initialRoute={initialRoute}
          routes={routes}
          authState={authState}
        >
          {children}
        </AllTheProviders>
      ),
      ...renderOptions,
    }),
  };
};

// Re-export everything
export * from '@testing-library/react';
export { customRender as render, userEvent };

// Helper to wait for async operations
export const waitForLoadingToFinish = () =>
  screen.findByText((content, element) => {
    return element?.tagName.toLowerCase() !== 'script';
  });

// Mock API responses
export const mockApiResponse = (url: string, response: any, status = 200) => {
  global.fetch = jest.fn().mockImplementation((requestUrl) => {
    if (requestUrl.includes(url)) {
      return Promise.resolve({
        ok: status >= 200 && status < 300,
        status,
        json: async () => response,
        text: async () => JSON.stringify(response),
      });
    }
    return Promise.reject(new Error('Not found'));
  });
};

// Helper to mock axios
export const mockAxios = () => {
  const mockedAxios = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
    create: jest.fn(() => mockedAxios),
    defaults: {
      headers: {
        common: {},
      },
    },
    interceptors: {
      request: {
        use: jest.fn(),
        eject: jest.fn(),
      },
      response: {
        use: jest.fn(),
        eject: jest.fn(),
      },
    },
  };

  return mockedAxios;
};

// Helper to create authenticated user for tests
export const createAuthenticatedUser = (overrides = {}) => ({
  id: '123',
  email: 'test@example.com',
  name: 'Test User',
  role: 'client',
  emailVerified: true,
  ...overrides,
});

// Helper to create mock tokens
export const createMockTokens = () => ({
  accessToken: 'mock-access-token',
  refreshToken: 'mock-refresh-token',
});

// Screen object for queries
import { screen } from '@testing-library/react';
