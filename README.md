# Elements · Elementler

Draw a landscape that reacts to your touch. A falling-sand experiment built with Svelte and Canvas.

![A flowering tree above a pond](public/lab-media/sand-garden.png)

## Play

Draw anywhere in the viewport. The collapsible palette at the top right remembers your last selection in Nature and Workshop. Choose from 18 materials or use the eraser.

- Draw clouds to rain on sprouts, then add snow and melt it with salt.
- Run a spark along a metal line to ignite powder in the simulation.
- Mix sand with lava to form glass. It can hold acid, but a blast can shatter it.
- Pour sand through the pond or draw walls to redirect the flow.
- Place sprouts and switch on rain. Drop lava into water to make stone and steam.
- Freeze a pond with ice or ignite wood and oil. The fire can spread to the tree.
- Pause to draw, undo up to 24 edits, clear the foreground or restore the garden. Export a transparent PNG at 5× resolution.

## Run

Use Node.js 22.23.1 or Node.js 24 and npm.

```sh
npm ci
npm test
npm run dev
```

Append `?lang=tr` for Turkish. Use `npm run build` for a production build.

## Implementation

[Simulation](src/components/lab/sand-garden.ts) · [Controls and renderer loop](src/components/lab/SandGarden.svelte)

The viewport-sized grid tracks material and lifetime in typed arrays. Each tick visits rows from bottom to top, varies the horizontal scan direction and marks swaps. Undo captures the random generator state alongside the grid. Heat reactions are local rules, without a continuous temperature or pressure field.

## License

Original code © 2026 Barbaros Hasan Gül · [MIT](LICENSE).
