# Patio planner

Interactive planner for a 16.7 m × 5.0 m flyover pergola. One unit is one metre. X runs along the house wall from the timber-arbour end, Z runs out into the yard, and Y is up.

The surrounding yard can be a Gaussian splat. The calibrated patio, the 5° flyover, and the furniture tools stay in the scene so you can line the splat up to them.

Splats are drawn with [Spark](https://sparkjs.dev/) (`@sparkjsdev/spark`). It reads both `.ply` (3D Gaussian splatting, including compressed SuperSplat / gsplat) and `.splat` (antimatter15).

## Run

```bash
npm install
npm run dev
```

Open the URL Vite prints (http://localhost:5173). Production build:

```bash
npm run build
npm run preview
```

## Splat

Put a `.ply` or `.splat` file in `public/splats/` and refresh. The planner loads the first file it finds. Those files are gitignored because a scan is often hundreds of megabytes. `public/splats/README.md` keeps the folder in git.

**Load splat** in the sidebar reads a file from disk without a rebuild. **Position**, **yaw**, and **scale** move the splat onto the patio rectangle. **Flip upright** turns a capture that was stored with Y down. **Save alignment** writes that transform to this browser (`localStorage`).

While a splat is loaded, the stand-in lawn and pool hide so the scan can sit around the patio. The pavers, house wall, and pergola stay.

## Planes

Three guides can be shown or hidden:

- **Ground** is the patio rectangle, 16.7 m along the wall by 5.0 m out.
- **Wall** is the house wall, the X–Y plane at the wall, up to the inner soffit.
- **Roof** is the 5° skillion. The inner soffit is 3.12 m at the wall and about 3.56 m at the outer edge.

The highlighted plane is the one a selected piece sticks to. Drag with the gizmo on X/Z. Wall pieces also move on Y. On the roof, Y slides the piece along the slope and the height follows the soffit. Fans and lights hang from the roof (or sit on the wall if that plane is active). Cabinets sit on the ground or against the wall.

## Other controls

- **Furniture** drops a dining set, lounge, outdoor kitchen, cabinet, planter, fire pit, fan, or light. **Upload .glb** adds a model.
- **Snap** defaults to 0.25 m and 15°.
- **Layouts** load three suggested arrangements. **Save** writes the current coordinates to this browser. **Export / Import JSON** moves a layout between machines. Custom GLB files are not embedded in the JSON.
- **Daylight** moves the sun. **Orbit**, **Top**, and **Walk** change the camera. Walk keeps the eye at 1.7 m: click the view to look, then WASD or the arrow keys.
- **Export Scene (.GLB)** downloads the pergola and furniture.
