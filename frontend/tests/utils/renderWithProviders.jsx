import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";

import authReducer from "../../src/store/authSlice";
import playerReducer from "../../src/store/playerSlice";

export function makeTestStore(preloadedState) {
  return configureStore({
    reducer: { auth: authReducer, player: playerReducer },
    preloadedState,
  });
}

export function renderWithProviders(
  ui,
  { store = makeTestStore(), route = "/", queryClient, ...renderOptions } = {}
) {
  const client =
    queryClient ??
    new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

  function Wrapper({ children }) {
    return (
      <Provider store={store}>
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
  }

  return { store, queryClient: client, ...render(ui, { wrapper: Wrapper, ...renderOptions }) };
}
