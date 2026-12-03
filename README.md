# Patio planner

Interactive planner for a 16.7 m × 5.0 m flyover pergola. One unit is one metre.

The Google Earth image is mapped so the rear house wall is 16.7 m. The white rectangle in that photo is the old cover (demolished, about 2.9 m deep). The 3D roof is the new flyover: 5.0 m out, 5° up away from the house, posts on the outer edge.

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

## Controls

- **Satellite overlay** shows or hides the aerial. **1 m grid** is optional.
- **Furniture** buttons drop a dining set, lounge, outdoor kitchen, planter, or fire pit. **Upload .glb** adds a model.
- Drag a piece on the ground to move it on X/Z. The gizmo does the same. **Rotate** turns it about the vertical axis only. Snap defaults to 0.25 m and 15°.
- **Layouts** load three suggested arrangements. **Save** writes the current coordinates to this browser. **Export / Import JSON** moves a layout between machines. Custom GLB files are not embedded in the JSON; upload them again after import.
- **Daylight** moves the sun. **Orbit**, **Top**, and **Walk** change the camera. Walk keeps the eye at 1.7 m: click the view to look, then WASD or the arrow keys.
- **Export Scene (.GLB)** downloads the pergola and furniture.

Coordinates: X runs along the wall from the timber-arbour end, Z runs out into the yard, Y is up.
