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

The sidebar is grouped into Pieces, Planes, Tiles, Splat, and View. **Show splat** hides the scan without unloading it. **Load splat** reads a file from disk without a rebuild. The pose is position, rotation about X, Y, and Z in degrees, and one scale. Rot X pitches about the axis along the wall, Rot Y turns about up, and Rot Z rolls about the axis out from the wall. The turn about Y is applied first, so pitch and roll stay perpendicular after the splat has been turned. **Flip upright** is a 180° turn about X, applied with Rot X. **Save alignment** writes that pose, plus the ground size and tilt and the roof height and slope, to a small library in this browser (`localStorage`). Entries are keyed by file name and a short sample of the file, so loading the same capture again restores the latest save for it. You can also pick, rename, or delete a saved alignment. The splat bytes are not stored.

While a splat is loaded, the stand-in lawn and pool hide so the scan can sit around the patio. The tiles, house wall, and pergola stay.

## Planes

Three guides can be shown or hidden. Those choices, and the new floor, front strip, left zone, splat, and 1 m grid, are remembered in this browser:

- **Ground** starts as the patio rectangle, 16.7 m along the wall by 5.0 m out. Width and depth resize it and do not move pieces already placed. Pitch and roll tip the slab a few degrees for drainage; the wall edge stays put, and positive pitch lowers the yard edge.
- **New floor** is offset from that reference. Positive left, right, and front grow the floor. Tiles sit only on this slab, and the slab can be hidden. Height and pitch carry furniture, cabinets, and other models with the floor. A floor model can be marked to stay level: it sits on the lowest floor point under its footprint and stays upright, so the slope cuts through it. The choice is saved with that piece and starts off. Changing the floor’s size leaves them where they are. A grass mask hides splat points above the tiles, the front strip, and the left zone, and anything under those footprints. It is not drawn on furniture or models. The height control is how far above the surfaces the mask reaches. Corner handles can be dragged in the floor plane; until one moves, tiles keep this rectangle, and after that they fill the polygon. Click a handle and Delete node removes it, down to three nodes. Done hides the handles and keeps the outline. A strip on the near edge, opposite the wall, starts at half the floor width and 30 cm past the tiles. Its corner is the far right, furthest from the wall. Width grows to the left from that corner, and depth grows toward the wall. It takes grass, fake turf, river cobble, crushed granite, or its own upload. A left zone is its own shape under the tiles. It starts 2 m left of the default patio and 1.2 m past that patio's front, and it is edited only by dragging its nodes. Delete node removes a selected handle. Done hides the handles. Moving the tile area or its handles does not move it. It takes grass, fake turf, river cobble, crushed granite, or its own upload.
- **Wall** is the house wall, the X–Y plane at z = 0, up to the ceiling at the wall. A cabinet on that plane sits with its back on the wall: the snap distance is half the cabinet depth.
- **Ceiling** has its own width, depth, height at the wall, and slope. It starts as the 5° skillion, 16.7 m × 5.0 m, 3.12 m at the wall. Changing the floor does not resize it. Changing the ceiling’s size leaves pieces where they are. Fans and downlights follow the ceiling height and slope.

The highlighted plane is the one a selected piece sticks to. Click a piece to select it, then drag it or use the gizmo on X/Z. A click on an unselected piece only selects it. Dragging the view over an unselected piece does not move it. Click empty space to deselect. Wall pieces also move on Y. On the ceiling, Y slides the piece along the slope while you drag it. Fans hang plumb from the ceiling and move with its height and slope. Ceiling lights are flush downlights (110 mm white flange, 90 mm light) and tilt with the ceiling. Either can sit on the wall if that plane is active. Cabinets sit on the new floor, or against the wall with the back face on z = 0.

## Floor tiles

The patio is a grid of 60 cm × 60 cm tiles on the new floor, including when that floor is resized or tilted. A dragged outline replaces that grid with one fill of the same texture. Flat floor models, such as a rug, sit just above the tile surface. Grout width defaults to 4 mm, and the grout color is editable. Sandstone, concrete, and terracotta swatches are built in. Packages dropped in `public/textures/tiles` are listed from each folder’s metadata and can be selected on the new floor, including base color, OpenGL normal, roughness, metalness, AO, and height when those files are present. The sheet is repeated at the physical size in the metadata. **Upload tile maps** adds a photo or a PBR set for the session. Those images are not written to `localStorage`.

## Other controls

- **Furniture** drops a dining set (1.5 m × 0.96 m, chairs on the long edges face the table), an L-shaped lounge (2.17 m × 1.45 m, seat depth 0.71 m), a side table (0.71 m × 0.71 m, 0.315 m high), cabinets, open-front 60 cm and 80 cm cabinets, a square corner cabinet, a planter, a fire pit, a fan, or a light. A light on the ceiling is a downlight. **Models** lists every `.glb` in `public/models`, including names with spaces, and places it on the floor. **Upload .glb** adds a file from this session. The app is 1 unit = 1 m. A file whose vertices are millimetres or centimetres is scaled so that 1 m is 1 unit; a node scale that already did that conversion is left alone. **Model scale** on the selected upload changes that size. **Move and rotate** are one gizmo, and they apply after the piece is selected. **Stay level on the low side** is only for a model sitting on the floor. Cabinets snap every 0.2 m, stay level on a pitched floor, and share one height for the run (the highest floor point under them).
- **Snap** defaults to 0.25 m and 15° for other pieces.
- **Layouts** load three suggested arrangements. **Save** writes the current coordinates to this browser. **Export / Import JSON** moves a layout between machines. Custom GLB files are not embedded in the JSON.
- **Daylight** moves the sun. **Orbit**, **Top**, and **Walk** change the camera. Walk keeps the eye 1.7 m above the new floor: click the view to look, then WASD or the arrow keys. The scene renders in the app.
