// Used for the live build (npm run build, Vercel). angular.json swaps this in for environment.ts.
// Local runs (ng serve) keep the localhost addresses in environment.ts.
export const environment = {
  production: true,
  apiBaseUrl: 'https://admin-api.vamaha.in/api',
  siteUrl: 'https://vamaha.tech',
  verdiq: {
    apiBaseUrl: 'https://know-ingredients-backend.onrender.com',
  },
  renewloop: {
    apiBaseUrl: 'https://api.vamaha.in',
  },
};
