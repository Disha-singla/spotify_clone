import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import PlayerContextProvider from "./context/PlayerContext.jsx";
import AuthBootstrap from "./context/AuthBootstrap.jsx";
import SocketConnection from "./context/SocketConnection.jsx";
import "./index.css";
import { store } from "./store/store.js";
import KeyboardContextProvider from "./context/KeyboardContext.jsx";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthBootstrap>
            <SocketConnection>
              <PlayerContextProvider>
                <KeyboardContextProvider>
                  <App />
                </KeyboardContextProvider>
              </PlayerContextProvider>
            </SocketConnection>
          </AuthBootstrap>
        </BrowserRouter>
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
);
