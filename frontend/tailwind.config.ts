import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#8B70D6',
          hover: '#7558C3',
          soft: '#F4F0FA',
          tint: '#EDE7FA',
        },
        secondary: {
          DEFAULT: '#B9A5F2',
          soft: '#F6F3FD',
        },
        background: '#F8F7FC',
        surface: '#FFFFFF',
        border: '#EAE6F2',
        ink: {
          DEFAULT: '#292438',
          muted: '#817B91',
          subtle: '#A39DB3',
        },
        success: {
          DEFAULT: '#269B72',
          soft: '#EAF6F1',
        },
        warning: {
          DEFAULT: '#E7A443',
          soft: '#FDF6EA',
        },
        danger: {
          DEFAULT: '#D95D76',
          soft: '#FCEFF2',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(41, 36, 56, 0.04)',
        elevated: '0 6px 20px rgba(41, 36, 56, 0.08)',
      },
    },
  },
  plugins: [],
} satisfies Config;
