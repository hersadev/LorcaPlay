# LorcaPlay

PWA para jugar y coleccionar **Disney Lorcana** desde el móvil. Se instala en la pantalla de inicio y funciona sin conexión una vez cargada.

## Funciones

### Colección
- Catálogo completo de cartas por expansión (datos de [Lorcast](https://lorcast.com)).
- Contador de copias normales y foil por carta.
- Progreso por expansión y global.
- Filtros: tengo / me faltan / repetidas, por tinta y por nombre o número.
- Exportar e importar la colección en JSON como copia de seguridad.

### Lore
- Contador para 2 a 4 jugadores, con nombre y color de tinta.
- Toca la mitad derecha del panel para sumar y la izquierda para restar, o usa los botones rápidos.
- Modo mesa: con 2 jugadores, el panel de arriba se gira para jugar cara a cara.
- Aviso a pantalla completa cuando alguien llega al objetivo (20 por defecto, configurable).

### Tablero
- Pon en juego personajes y localizaciones buscándolos en el catálogo (o solo entre los de tu colección), o crea una carta manual.
- Cada carta muestra fuerza, voluntad restante y lore.
- Añade o quita daño; al igualar su voluntad queda **desterrada** y pasa al descarte (se puede devolver).
- **Misionar** agota la carta y suma su lore al jugador.
- **Empezar turno** prepara las cartas del jugador y suma el lore de sus localizaciones.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173/LorcaPlay/
npm run build    # genera dist/ con el service worker
npm run preview  # sirve la build
npm run lint
```

Stack: Vite, React, TypeScript y `vite-plugin-pwa`. La colección y la partida se guardan en `localStorage`; el catálogo de cartas, en IndexedDB (se refresca cada 3 días).

## Despliegue

Cada push a `main` publica la app en GitHub Pages mediante `.github/workflows/deploy.yml`. Hay que activar una vez **Settings → Pages → Source: GitHub Actions** en el repositorio.

---

LorcaPlay es un proyecto de aficionado sin relación con Disney ni Ravensburger. Las imágenes y los datos de las cartas pertenecen a sus propietarios.
