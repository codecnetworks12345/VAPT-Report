import type { Config } from 'tailwindcss';

const preset = {
  darkMode: ['class'],
  content: [],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // Exact "Material Able" accent palette (matches the light reference and
        // the dark navy dashboard). Blue primary + coordinated status tones.
        neon: {
          cyan: '#4680ff', // primary blue
          green: '#2ed8b6', // success
          violet: '#7759de', // purple accent
          pink: '#e14eca', // magenta accent
          amber: '#ffb64d', // warning
          red: '#ff5370', // danger
        },
        severity: {
          critical: '#dc2626',
          high: '#ea580c',
          medium: '#f59e0b',
          low: '#3b82f6',
          info: '#64748b',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      backgroundImage: {
        // Background art removed for a clean, professional surface. These keys
        // are kept as no-ops so existing `bg-*` utilities render plain.
        'grid-pattern': 'none',
        'radial-fade': 'none',
        'cyber-glow': 'none',
      },
      backgroundSize: {
        grid: '40px 40px',
      },
      boxShadow: {
        // Neutral depth shadows instead of coloured glows.
        glow: '0 4px 24px -8px rgb(0 0 0 / 0.5)',
        'glow-sm': '0 2px 12px -4px rgb(0 0 0 / 0.4)',
        'inner-glow': 'inset 0 1px 0 hsl(var(--foreground)/0.06)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulse_ring: {
          '0%': { transform: 'scale(1)', opacity: '0.6' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.95) translateY(8px)' },
          to: { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'check-draw': {
          to: { 'stroke-dashoffset': '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fade-in 0.4s ease-out both',
        shimmer: 'shimmer 2.5s linear infinite',
        'pulse-ring': 'pulse_ring 1.6s cubic-bezier(.215,.61,.355,1) infinite',
        'scale-in': 'scale-in 0.18s cubic-bezier(.16,1,.3,1) both',
        'check-draw': 'check-draw 0.45s cubic-bezier(.65,0,.35,1) 0.15s forwards',
      },
    },
  },
  plugins: [],
} satisfies Partial<Config>;

export default preset;
