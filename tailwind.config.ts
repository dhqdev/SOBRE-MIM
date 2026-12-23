import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

/** Cor vinda das variáveis do index.css; aceita opacidade (ex.: bg-foreground/10). */
const token = (name: string) => `hsl(var(--${name}))`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      // A partir daqui a página usa o desenho de computador.
      desk: '860px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        background: token('background'),
        foreground: token('foreground'),
        'muted-foreground': token('muted-foreground'),
        card: token('card'),
        border: token('border'),
        accent: token('accent'),
        online: token('online'),
        horizon: token('horizon'),
        tint: {
          laranja: token('tint-laranja'),
          lilas: token('tint-lilas'),
          verde: token('tint-verde'),
          azul: token('tint-azul'),
          noite: token('tint-noite'),
        },
      },
      fontFamily: {
        sans: ['"Geist Variable"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        lg: '12px',
        md: '10px',
        sm: '8px',
      },
      transitionTimingFunction: {
        suave: 'cubic-bezier(0.2, 0.75, 0.2, 1)',
      },
    },
  },
  plugins: [animate],
} satisfies Config;
