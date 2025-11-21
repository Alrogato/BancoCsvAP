/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // Colores extraídos de la imagen
        'banco-dark': '#202020',   // El fondo gris oscuro exacto de la imagen
        'banco-accent': '#F23E1A', // El color rojo anaranjado vibrante del texto y la 'Ff'
        
        // Colores complementarios ajustados para la nueva paleta
        'banco-card': '#2a2a2a',    // Un tono ligeramente más claro para tarjetas, para dar profundidad
        'banco-text-muted': '#888888', // Un gris medio para texto secundario que no compita con el rojo
        'banco-success': '#10b981', // Mantenemos el verde esmeralda para estados de éxito
        'banco-error': '#ef4444',   // Rojo estándar para errores
      }
    },
  },
  plugins: [],
}

