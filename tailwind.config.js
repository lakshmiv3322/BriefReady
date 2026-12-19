/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'brand-ink': '#0F1B3D',
        'brand-indigo': '#4338CA',
        'brand-indigo-soft': '#E0E7FF',
        'brand-bg': '#FAF9F6',
        'brand-card': '#FFFFFF',
        'brand-line': '#E7E5E4',
        'brand-muted': '#475569',
        'confirmed-fg': '#166534',
        'confirmed-bg': '#DCFCE7',
        'confirmed-mark': '#BBF7D0',
        'unclear-fg': '#92400E',
        'unclear-bg': '#FEF3C7',
        'unclear-mark': '#FDE68A',
        'missing-fg': '#B91C1C',
        'missing-bg': '#FEE2E2',
        'missing-mark': '#FECACA',
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'sans-serif'],
        display: ['Source Serif 4 Variable', 'Georgia', 'serif'],
      },
      borderRadius: {
        card: '14px',
        input: '10px',
      },
      boxShadow: {
        soft: 'var(--elevation-1)',
        raised: 'var(--elevation-2)',
      },
      maxWidth: {
        landing: '1120px',
        app: '1200px',
        reading: '68ch',
      },
      transitionDuration: {
        fast: '120ms',
        base: '200ms',
      },
    },
  },
  plugins: [],
};
