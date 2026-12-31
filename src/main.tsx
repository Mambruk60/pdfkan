import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initPlatform } from "./lib/native";
import "./styles/tokens.css";
import "./styles/index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

initPlatform();

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* offline support is progressive; ignore registration failures */
    });
  });
}
