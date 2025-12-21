import React, { FC, ReactElement, ReactNode } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { Provider } from "mobx-react";
import { ThemeProvider } from "next-themes";
import { SWRConfig } from "swr";
import mockRouter from "next-router-mock";

// Mock stores
import { RootStore } from "@/store/root.store";

interface ITestProviderProps {
  children: ReactNode;
  initialState?: any;
}

// Create test store
export const createMockRootStore = (initialState?: any): RootStore => {
  // Mock implementation - you'll need to adjust based on your actual store structure
  const mockStore = {
    user: {
      currentUser: null,
      isAuthenticated: false,
      ...initialState?.user,
    },
    workspace: {
      workspaces: [],
      currentWorkspace: null,
      ...initialState?.workspace,
    },
    project: {
      projects: [],
      currentProject: null,
      ...initialState?.project,
    },
    issue: {
      issues: [],
      ...initialState?.issue,
    },
    // Add other stores as needed
  } as unknown as RootStore;

  return mockStore;
};

// Create wrapper component with all providers
const AllTheProviders: FC<ITestProviderProps> = ({ children, initialState }) => {
  const mockStore = createMockRootStore(initialState);

  return (
    <Provider {...mockStore}>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <SWRConfig
          value={{
            dedupingInterval: 0,
            fetcher: () => Promise.resolve({}),
            provider: () => new Map(),
          }}
        >
          {children}
        </SWRConfig>
      </ThemeProvider>
    </Provider>
  );
};

// Custom render method that includes providers
const customRender = (ui: ReactElement, options?: Omit<RenderOptions, "wrapper"> & { initialState?: any }) => {
  const { initialState, ...renderOptions } = options || {};

  return render(ui, {
    wrapper: ({ children }) => <AllTheProviders initialState={initialState}>{children}</AllTheProviders>,
    ...renderOptions,
  });
};

// Re-export everything
export * from "@testing-library/react";
export { customRender as render };

// Test data generators
export const generateTestUser = (overrides?: any) => ({
  id: "test-user-id",
  email: "test@example.com",
  username: "testuser",
  first_name: "Test",
  last_name: "User",
  display_name: "Test User",
  avatar: "",
  is_active: true,
  ...overrides,
});

export const generateTestWorkspace = (overrides?: any) => ({
  id: "test-workspace-id",
  name: "Test Workspace",
  slug: "test-workspace",
  owner: generateTestUser(),
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

export const generateTestProject = (overrides?: any) => ({
  id: "test-project-id",
  name: "Test Project",
  identifier: "TST",
  description: "Test project description",
  workspace: "test-workspace-id",
  network: 0,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

export const generateTestIssue = (overrides?: any) => ({
  id: "test-issue-id",
  name: "Test Issue",
  description_html: "<p>Test issue description</p>",
  priority: "medium",
  state: "backlog",
  project: "test-project-id",
  workspace: "test-workspace-id",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

// Mock next/router
export { mockRouter };

// Helper to wait for async updates
export const waitForComponentUpdate = () => new Promise((resolve) => setTimeout(resolve, 0));

// Helper to mock API responses
export const mockApiResponse = (data: any, error?: any) => {
  if (error) {
    return Promise.reject(error);
  }
  return Promise.resolve({ data });
};
