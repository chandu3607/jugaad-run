# Dilli Ki Daud

Run `npm run dev` from the project directory. For an optimized local build, run `npm run build` and then `npm start`. Open the URL printed by Next.js in a browser with WebGL 2 enabled.

Press any arrow to start immediately or skip the intro. The same key performs the first action. Follow the coins along a clear lane. Use A and D or the horizontal arrows to switch lanes. Use W, Space or Up to jump. Use S or Down to drop into a slide. Swipes perform the same four actions. Escape toggles pause. The character screen supports dragging to rotate and three jacket colours.

Every 400 metres the street changes. Each 300 metres adds a score multiplier up to 5×. Power-ups last eight seconds. Cutting Chai adds speed, Jugaad Magnet attracts coins, Auto Ride protects against collisions, Samosa Power doubles points, and Desi Chappal raises jump height.

## Development

- `game/engine.ts` contains the fixed step simulation, collision shapes, difficulty curve and obstacle pool. `node --test scripts/game.test.mjs` exercises the simulation against Rapier.
- `game/world.ts` updates the reusable street, actors, camera, particles and pooled props. `game/Scene.tsx` hosts React Three Fiber. Rapier supplies shape intersection queries at the simulation step. The automatic world step is paused because there are no dynamic rigid bodies.
- `game/state.ts` owns screen transitions and validated local storage under the key `daud`. The selected outfit is saved immediately.
- `game/audio.ts` creates original PCM sounds locally, played through Howler. Dialogue uses the browser speech service with hi-IN. Pronunciation and availability depend on the device.
- `node scripts/runner.mjs` regenerates the local 4,136-triangle GLB. It writes to public/models/runner.glb. Use `node scripts/runner.mjs --hero` to build the current player model, public/models/orange.glb, with 12,344 triangles and a quilted jacket. The plain model is used by supporting characters. The updated portrait in public/references/orange-runner.webp is derived from the orange jacket photo and is mapped at runtime and the animation tracks live in game/actor.ts. The local skeleton has 13 bones. The GLB alone does not include a portrait texture or the runtime clips.
- The cover, A-pose, supporting faces and shopfront textures were generated for the project. The supplied portrait and derived images should be cleared for the intended distribution before release. The local Anton and Barlow Condensed fonts have license files in public/.

## Meshy export status

These tasks refer to the earlier black jacket character. The current orange jacket character uses local geometry. The account balance changed from 100 to 73. No other Meshy generation was authorized. Meshy reported success for all five tasks. The Free plan had zero extra downloads. GLB export was denied and no Meshy model or animation binary has been shipped. A thumbnail is stored in public/references/meshy-preview.png. The thumbnail shows a different facial likeness. The topology, final scale, skinning, textures and animation timing of the exported files remain unverified.

| Task | Credits | ID |
|---|---:|---|
| Runner, T2.5, 24,000 triangle target, Meshy 7 PBR | 15 | 01a28dae-191c-7006-bbce-93360d93bf21 |
| Biped compatibility | 1 | 01a28daf-1a42-7581-a30d-bd5887457b8a |
| Mixamo rig with run and walk | 5 | 01a28daf-dfb3-70f8-97a6-75c8c4f10508 |
| Jump Run, action 13 | 3 | 01a28db0-27f7-7062-847f-005c91f21417 |
| Slide Light, action 516 | 3 | 01a28db0-92a3-73a2-ad8e-1c7233634a34 |

When export is available, retrieve the existing rig, walk, run, jump and slide as separate files. Keep the local runner available for fallback. Inspect bone names, orientation, height, root motion and clip duration before adapting the actor controller. The local animation tracks and vertex tinting depend on the local skeleton and cannot directly drive a Mixamo asset.

## Scope of this version

The main menu uses an animated illustration. The game and outfit screen render in 3D. The street districts share modular geometry. Traffic, shops, pedestrians, audio ambience and the intro are stylized approximations. This build uses procedural poses and a shared body rig, with variations in clothing, face, scale and accessories. There is no motion capture or facial animation. GPU instancing, pooled items, distance culling, WebP textures and adaptive resolution reduce rendering cost. Mesh compression and multiple authored geometry LODs are still outstanding. Browser emulation does not establish physical phone performance or long-session memory stability.
