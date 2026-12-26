# LorcaPlay

PWA para jugar y coleccionar **Disney Lorcana** desde el móvil. Se instala en la pantalla de inicio y funciona sin conexión una vez cargada.

## Funciones

### Colección
- Catálogo completo de cartas por expansión (datos de [Lorcast](https://lorcast.com)).
- Copias normales y foil, con **idioma y estado** de cada una.
- Progreso por expansión y global, y **valor estimado** con precios de TCGplayer (en dólares), incluidas tus 10 cartas más valiosas.
- Filtros: tengo / faltan / repetidas / deseadas, tinta, tipo, rareza, coste y nombre o número. Orden por número, nombre, coste o precio.
- **Escáner con la cámara**: lee la línea de colección de la carta («12/204 • EN • 1») y la añade, con su idioma. También se pueden añadir por número.
- **Deseos y cambios**: marca las cartas que buscas; las copias que pasan de las que quieres conservar se ofrecen para cambiar. Se comparten como enlace o como texto, y al abrir un enlace ajeno se resaltan las cartas que encajan con tu colección.
- Exportar e importar la colección en JSON como copia de seguridad.

### Lore
- Contador para 2 a 4 jugadores, con nombre y una o dos tintas.
- Toca la mitad derecha del panel para sumar y la izquierda para restar, o usa los botones rápidos.
- Modo mesa: con 2 jugadores, el panel de arriba se gira para jugar cara a cara.
- Aviso a pantalla completa cuando alguien llega al objetivo (20 por defecto, configurable).
- **Historial de partidas** con victorias y porcentaje por jugador y por tintas, turnos y duración media.

### Tablero
- Pon en juego personajes y localizaciones del catálogo (o solo de tu colección), o crea una carta manual.
- **Turnos**: «Pasar turno» da el turno al siguiente jugador, prepara sus cartas, seca la tinta, recupera su tinta y suma el lore de sus localizaciones.
- **Tintero**: cartas en el tintero y tinta disponible; al jugar una carta se paga su coste.
- **Tinta fresca**: una carta recién jugada no puede misionar ni desafiar ese turno (salvo con Prisa).
- **Desafiar**: eliges el objetivo y se aplica el daño a los dos, con Evasivo, Guardaespaldas, Desafiante +N y Resistir +N.
- Daño manual; al igualar la voluntad la carta queda **desterrada** y pasa al descarte (se puede devolver).
- **Deshacer** cualquier jugada y registro de la partida.

### General
- Vibración al tocar contadores, al desterrar y al ganar, y pantalla siempre encendida durante la partida (configurables en Ajustes).
- Aviso cuando hay una versión nueva de la app.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173/LorcaPlay/
npm run build    # genera dist/ con el service worker
npm run preview  # sirve la build
npm run lint
```

Stack: Vite, React, TypeScript y `vite-plugin-pwa`. La colección y la partida se guardan en `localStorage`; el catálogo de cartas, en IndexedDB (se refresca cada 3 días). El escáner usa Tesseract.js, que se descarga solo la primera vez que se abre.

## Despliegue

Cada push a `main` publica la app en GitHub Pages mediante `.github/workflows/deploy.yml`. Hay que activar una vez **Settings → Pages → Source: GitHub Actions** en el repositorio.

---

LorcaPlay es un proyecto de aficionado sin relación con Disney ni Ravensburger. Las imágenes y los datos de las cartas pertenecen a sus propietarios.
