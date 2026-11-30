import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { paymentConfig } from './src/infrastructure/payment-gateway/paymentConfig/paymentConfig.ts';

const envDir = '../..';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, 'VITE_');
  const apiUrl = env.VITE_API_URL;
  if (!apiUrl) throw new Error('VITE_API_URL is required: set it in the repository root .env');

  return {
    envDir,
    plugins: [react(), tailwindcss()],
    define: {
      __API_URL__: JSON.stringify(apiUrl),
      __PAYMENT__: JSON.stringify(paymentConfig(env)),
      __DEV__: JSON.stringify(mode === 'development'),
    },
    server: { port: 5173, strictPort: true },
    preview: { port: 4173, strictPort: true },
  };
});
