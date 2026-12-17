# Sàigòn Corner website

A static SolidJS + Vite site. The viewport is fixed. The scroll wheel, touch, or arrow keys move a camera through five illustrated SVG scenes:

1. **Welcome**: the shopfront. The door swings open and the camera walks through it.
2. **Inside**: the dining room. The camera dives into the phin coffee.
3. **Highlands**: the coffee plantation. The van drives off and the camera zooms through its window.
4. **Saigon**: Linh at a street food stall. A finger snap flashes to the next scene.
5. **Kitchen**: Linh at the wok, with a link to the menu.

## Commands

```bash
npm install
npm run dev
npm run build    # static output in dist/
```

## How it works

- `src/journey/createCamera.ts` turns input into a camera position from 0 to 4. When input stops, the camera eases onto the nearest whole scene.
- `src/journey/Stage.tsx` draws the current scene with the next one nested inside its portal (door, coffee, van window) at `1/zoom`. The camera scales the portal up until it fills the frame, so the hand-off between scenes has no seam.
- `src/journey/scenes.tsx` lists each scene with its copy, its nav label, and its transition: the portal shape, focal point, zoom, and an optional tint.
- `src/scenes/*.tsx` are the illustrations. All share a 1600×900 viewBox and receive `u`, the scene's local progress, for scroll-driven animation. Ambient motion (steam, swaying plants, flames) is CSS in `src/index.css`.
- `src/data/menu.ts` holds the menu shown in the menu sheet.

In dev, add `?at=1.6` to the URL to freeze the camera partway through a transition.
