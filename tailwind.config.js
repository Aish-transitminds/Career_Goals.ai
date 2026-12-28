/**
 * CareerGoals design tokens: an iOS-inspired system with one accent colour.
 * Use these names (ink, muted, tint, canvas, fill, line) instead of hex values in components.
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1C1C1E',
        muted: '#63636A',
        canvas: '#F2F2F7',
        fill: '#ECECF1',
        line: '#E3E3E8',
        tint: { DEFAULT: '#17594A', dark: '#0F4437', soft: '#E4EFEB' },
        gold: { DEFAULT: '#9A6A14', soft: '#FAF1DD' },
        // Neutral greys in place of Tailwind's blue-tinted slate
        slate: {
          50: '#F8F8FA',
          100: '#F2F2F7',
          200: '#E5E5EA',
          300: '#D1D1D6',
          400: '#74747B',
          500: '#63636A',
          600: '#515156',
          700: '#3A3A3C',
          800: '#2C2C2E',
          900: '#1C1C1E',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'Inter', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      // iOS text sizes: caption 12, footnote 13, subhead 15, body 17
      fontSize: {
        '2xs': ['12px', '16px'],
        xs: ['13px', '18px'],
        sm: ['15px', '21px'],
        base: ['17px', '24px'],
        lg: ['19px', '25px'],
        xl: ['21px', '27px'],
      },
      borderRadius: {
        md: '8px',
        lg: '10px',
        xl: '14px',
        '2xl': '20px',
        '3xl': '28px',
      },
      boxShadow: {
        '2xs': '0 1px 2px rgba(0, 0, 0, 0.04)',
        xs: '0 1px 2px rgba(0, 0, 0, 0.05)',
        sm: '0 1px 3px rgba(0, 0, 0, 0.06)',
        card: '0 1px 2px rgba(0, 0, 0, 0.03), 0 6px 20px rgba(0, 0, 0, 0.04)',
        float: '0 12px 40px rgba(0, 0, 0, 0.16)',
      },
    },
  },
  plugins: [],
};
