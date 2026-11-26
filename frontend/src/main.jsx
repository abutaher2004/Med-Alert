import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { applyTheme, loadTheme } from "./data/theme.js";
import "./index.css";

// Page dekhanor age theme lagiye nei, jate dark theke light e jhilik na dey
applyTheme(loadTheme());

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);