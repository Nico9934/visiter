# 🎨 Guía de Tipografía Global - Visiter

## Configuración Actual (Tailwind v4)

La tipografía está configurada en **`src/app/globals.css`** usando variables CSS:

```css
@theme inline {
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

body {
  font-family: var(--font-geist-sans), Arial, Helvetica, sans-serif;
}
```

## ¿Cómo cambiar la tipografía?

### Opción 1: Usar Google Fonts (Recomendado)

1. **Editar `src/app/layout.jsx`** y agregar tu fuente:

```jsx
import { Inter, Montserrat, Roboto } from 'next/font/google';

// Configurar la fuente
const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-body',
  display: 'swap',
});

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${montserrat.variable} ${roboto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
```

2. **Actualizar `globals.css`**:

```css
@theme inline {
  /* Headers y títulos con presencia */
  --font-display: var(--font-display);
  
  /* Cuerpo de texto */
  --font-body: var(--font-body);
}

body {
  font-family: var(--font-body), Arial, sans-serif;
}

/* Aplicar fuente display a headers */
h1, h2, h3, h4, h5, h6, .font-display {
  font-family: var(--font-display), Arial, sans-serif;
}
```

3. **Usar en componentes**:

```jsx
<h1 className="text-3xl font-bold">Visiter</h1>  // Usa --font-display automáticamente
<p className="text-base">Texto normal</p>        // Usa --font-body
```

### Opción 2: Usar Fuente Local (.ttf/.woff2)

1. **Crear carpeta** `frontend/src/fonts/`
2. **Copiar archivos** (ej: `MiFuente-Bold.woff2`, `MiFuente-Regular.woff2`)
3. **Actualizar `globals.css`**:

```css
@font-face {
  font-family: 'MiFuente';
  src: url('/fonts/MiFuente-Regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'MiFuente';
  src: url('/fonts/MiFuente-Bold.woff2') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}

@theme inline {
  --font-display: 'MiFuente', sans-serif;
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-display);
}
```

## Tipografías Recomendadas

### Para Headers/Títulos con Presencia:
- **Montserrat** - Moderna, geométrica, fuerte
- **Raleway** - Elegante, refinada
- **Poppins** - Friendly, moderna
- **Bebas Neue** - Display, impactante

### Para Texto de Cuerpo:
- **Inter** - Excelente legibilidad
- **Roboto** - Limpia, neutral
- **Open Sans** - Amigable, profesional
- **Source Sans Pro** - Clásica, confiable

## Ejemplo Completo (Montserrat + Inter)

**`layout.jsx`**:
```jsx
import { Montserrat, Inter } from 'next/font/google';

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${montserrat.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
```

**`globals.css`**:
```css
@theme inline {
  --font-display: var(--font-display);
  --font-body: var(--font-body);
}

body {
  font-family: var(--font-body), system-ui, sans-serif;
}

h1, h2, h3, h4, h5, h6, 
.font-display,
.sidebar-title,
.modal-title {
  font-family: var(--font-display), system-ui, sans-serif;
}
```

## Probar sin Código

Para probar rápido en Chrome DevTools:

1. Abrir DevTools (F12)
2. En Console:
   ```js
   document.body.style.fontFamily = '"Montserrat", sans-serif';
   document.querySelectorAll('h1, h2, h3').forEach(el => {
     el.style.fontFamily = '"Bebas Neue", cursive';
   });
   ```

3. Ver cómo se ve y luego implementar en el código

## Clases Tailwind Útiles

```jsx
<h1 className="font-display text-4xl font-bold">Título Principal</h1>
<h2 className="font-display text-2xl font-semibold">Subtítulo</h2>
<p className="font-body text-base">Párrafo normal</p>
<p className="font-mono text-sm">Código monoespaciado</p>
```

## Recursos

- **Google Fonts**: https://fonts.google.com/
- **Font Squirrel**: https://www.fontsquirrel.com/ (fuentes gratuitas)
- **Next.js Fonts**: https://nextjs.org/docs/app/building-your-application/optimizing/fonts
