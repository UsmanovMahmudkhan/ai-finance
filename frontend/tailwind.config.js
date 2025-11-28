/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                stripe: {
                    50: '#f7f9fc',
                    100: '#eef2f6',
                    200: '#e3e8ee',
                    300: '#cdd5df',
                    400: '#9aa5b1',
                    500: '#635bff', // Stripe Blurple
                    600: '#544dc9',
                    700: '#433d99',
                    800: '#322d72',
                    900: '#211e4b',
                },
                slate: {
                    850: '#1e293b', // Darker slate for contrast
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            animation: {
                'fade-in': 'fadeIn 0.5s ease-out',
                'slide-up': 'slideUp 0.5s ease-out',
                'pulse-slow': 'pulse 3s infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%': { transform: 'translateY(20px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' },
                },
            },
        },
    },
    plugins: [],
}
