/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'brand-ink': '#0F1B3D',
        'brand-indigo': '#4338CA',
        'brand-indigo-soft': '#E0E7FF',
        'brand-bg': '#F3F6FD',
        'brand-card': '#FFFFFF',
        'brand-line': '#D9E0F0',
        'brand-muted': '#475569',
        'confirmed-fg': '#166534',
        'confirmed-bg': '#DCFCE7',
        'confirmed-mark': '#BBF7D0',
        'unclear-fg': '#92400E',
        'unclear-bg': '#FEF3C7',
        'unclear-mark': '#FDE68A',
        'missing-fg': '#B91C1C',
        'missing-bg': '#FEE2E2',
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
        input: '12px',
      },
      boxShadow: {
        soft: '0 4px 16px rgba(15,27,61,0.08)',
      },
    },
  },
  plugins: [],
};
