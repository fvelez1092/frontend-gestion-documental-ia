import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/document": {
        target: "https://f93wbdc3-5000.brs.devtunnels.ms",
        //target: "http://localhost:5000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
