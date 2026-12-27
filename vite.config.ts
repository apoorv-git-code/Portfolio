import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: { manualChunks: { motion: ["motion/react"], parallax: ["gsap", "gsap/ScrollTrigger"] } },
    },
  },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
})
