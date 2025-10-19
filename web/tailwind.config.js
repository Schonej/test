import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      // Keep existing tokens so nothing breaks
      colors: {
        'primary-blue': '#1a58a6',
        navy: '#232938',
        'pale-blue': '#d4e2fc',
        'background-dark': '#232938',
        'background-light': '#f4f7fa',
        primary: '#232939',
        accent: '#D4E3FF',

        // 2025 design tokens
        sw: {
          primary: '#1E348A',  // Primary Blue
          accent:  '#3882F6',  // Accent Blue
          blue50:  '#DBEAFE',

          success: '#109961',
          warn:    '#F5800B',
          error:   '#EF4444',

          // Mode-dependent via CSS vars (define later if you want)
          bg:   'var(--sw-bg)',
          text: 'var(--sw-text)',
          sub:  'var(--sw-sub)',
          brd:  'var(--sw-border)',
        },
      },
      fontFamily: {
        display: ['Rajdhani', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'Arial', 'sans-serif'],
        abeezee: ['var(--font-abeezee)', 'sans-serif'],
        rajdhani: ['var(--font-rajdhani)', 'sans-serif'],
      },
      borderRadius: {
        xl: '8px',
        '2xl': '1.5rem',
      },
      letterSpacing: {
        wide2: '.04em',
      },
    },
  },
  plugins: [typography],
};

export default config;
