# Shadow-World

Shadow-World is a browser sandbox where one person can change a space while another walks through it. The **Architect** edits a top-down 2D blueprint and sees the Explorer's position and viewing direction. The **Explorer** sees those edits immediately in 3D. A solo user can try both roles in split-screen mode.

## Who can use it and why?

| End users                          | Practical use                                                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Puzzle players and friends         | Build a maze together. The Architect can see the entire route and use shockwave pings to guide the Explorer through blind turns.                        |
| Level designers and playtesters    | Try different corridor widths, wall placements, and lighting while a playtester walks the route. Watch where they hesitate or lose sight of a landmark. |
| Teachers and students              | Practice reading maps and reasoning about perspective. Predict what the Explorer can see from the blueprint, then check the prediction in 3D.           |
| Web developers and creative coders | Study how Canvas 2D and Three.js render the same coordinates and how browser tabs exchange movement and scene updates.                                  |

## Try a navigation challenge

1. Open Split or choose one role in each of two tabs in the same browser profile.
2. Have the Architect place a beacon behind a wall and leave a path around it.
3. Have the Explorer find the beacon using only the 3D view. The Architect can ping the next turn if the Explorer gets stuck.
4. Move the route by erasing and redrawing a wall. Try again and compare which landmarks helped the Explorer find the way.

The players decide when the challenge is complete. The sandbox has no automatic scoring or saved levels.

## Getting started

Run npm ci and npm run dev. Open the displayed URL in two tabs of the same browser profile. Choose Architect and Explorer, or use Split for both views. A sample scene loads when the first tab opens. Closing all tabs resets it.

## Controls

Open the **Wall** dropdown to choose a tool. The bottom hint follows the selection.

| Tool                            | Gesture                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------- |
| Wall, Sketch                    | Drag a straight line or draw a freehand path.                                 |
| Room                            | Drag between opposite corners.                                                |
| Circle, Triangle, Hexagon, Star | Drag outward from the center to set the size and orientation.                 |
| Beacon, Vortex, Crystal, Halo   | Tap to place a light, particle vortex, crystal, or decorative ring.           |
| Move, Erase                     | Drag or tap an object or a shape's edge. Each stroke or shape stays together. |
| Pan                             | Drag the map. Shift-drag and right-drag also work with other tools.           |

Use the color and sliders button to set a color for new objects, choose a wall height, or toggle half-meter snapping. Sketch always draws freely. Use the radio button to ping and the wheel or +/- to zoom.

Undo and redo work with the arrow buttons or Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. The editor keeps 50 local edits, including Clear scene and Sample. An incoming map edit clears local history. Escape cancels a drawing or closes a menu.

WASD moves the Explorer. Drag to look or use the horizontal arrow keys to turn. Touch devices have a movement joystick.

## Synchronization and remote sessions

The scene and Explorer pose are separately versioned. Use one active builder and one active Explorer. Concurrent edits to the same field use last-writer-wins ordering. Pings are transient.

For a trusted remote session, import `connectPeer` from `src/state/world.ts` and call it with an open WebSocket connected to a JSON relay or an open reliable ordered RTCDataChannel. Call the returned cleanup function on disconnect. The application supplies packet transport and initial state exchange. Hosting, room access and WebRTC signaling are external. Use one bridge per local browser group.

## Project structure

- `src/main.tsx` mounts the app and handles view selection.
- `src/components/` contains the Architect, Explorer, and landing page illustration.
- `src/state/world.ts` defines shared coordinates, state, and synchronization.
- `src/styles/` contains global styles and the Tailwind entry point.
- `tests/sync.test.mjs` runs the two-tab browser test.

## Build and test

Run `npm run build` for a production build. With Microsoft Edge installed, run `npm test` for the two-tab smoke test.
