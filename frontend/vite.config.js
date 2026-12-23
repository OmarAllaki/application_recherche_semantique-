import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.VITE_PROXY_TARGET || "http://localhost:5000";

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        "/api": { target: apiTarget, changeOrigin: true, secure: false },
      },
    },
    preview: {
      port: 5173,
      proxy: {
        "/api": { target: apiTarget, changeOrigin: true, secure: false },
      },
    },
    build: {
      target: "es2020",
      sourcemap: false,
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          // Bibliothèques lourdes isolées : meilleur cache navigateur
          manualChunks(id) {
            if (!id.includes("node_modules")) return undefined;
            if (id.includes("chart.js") || id.includes("react-chartjs-2")) return "charts";
            if (id.includes("react-markdown") || id.includes("remark") || id.includes("micromark") || id.includes("mdast") || id.includes("hast"))
              return "markdown";
            if (id.includes("lucide-react")) return "icons";
            if (id.includes("react-router") || id.includes("react-dom") || id.includes("/react/") || id.includes("scheduler"))
              return "react";
            return "vendor";
          },
        },
      },
    },
  };
});
