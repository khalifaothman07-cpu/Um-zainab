import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import App from "./App";
import { isPreview } from "./lib/env";
import "./index.css";

// Preview builds run inside a link that has no server-side routing, so they
// keep the current page in memory instead of the address bar.
const Router = isPreview ? MemoryRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
);
