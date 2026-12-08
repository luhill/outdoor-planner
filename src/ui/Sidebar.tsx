import { useEffect, useRef, useState } from 'react'
import { libraryModelUrl } from '../libraryModels'
import { formatHour, sunAngles } from '../calib'
import { frontZonePlacement } from '../floorShape'
import { floorSize, pieceWorld, roofHeight } from '../planes'
import { BUILTIN_PRESETS } from '../presets'
import { actions, usePlanner, type AlignmentRecord } from '../store'
import { TILE_IMAGE_ACCEPT, TILE_MAP_KINDS, TILE_MAP_LABEL, type TileMapKind } from '../tileMaps'
import { BUILTIN_TILES } from '../textures'
import { ZONE_MATERIALS, ZONE_TEXTURE_IDS } from '../zoneMaterials'
import { TYPE_LABEL, type FurnitureItem, type FurnitureType, type SnapPlaneId } from '../types'

const CATALOG: FurnitureType[] = ['cabinet60', 'cabinet60open', 'cabinet80', 'cabinet80open', 'corner', 'wine', 'gas', 'kamado', 'sink', 'fan', 'light', 'dining', 'lounge', 'side', 'planter', 'firepit']
const PLANES: { id: SnapPlaneId; label: string }[] = [
  { id: 'ground', label: 'Floor' },
  { id: 'wall', label: 'Wall' },
  { id: 'roof', label: 'Ceiling' },
]

export function Sidebar() {
  const items = usePlanner((s) => s.items)
  const selectedId = usePlanner((s) => s.selectedId)
  const snap = usePlanner((s) => s.snap)
  const snapSize = usePlanner((s) => s.snapSize)
  const activePlane = usePlanner((s) => s.activePlane)
  const showGround = usePlanner((s) => s.showGround)
  const showWall = usePlanner((s) => s.showWall)
  const showRoof = usePlanner((s) => s.showRoof)
  const showFloor = usePlanner((s) => s.showFloor)
  const showStrip = usePlanner((s) => s.showStrip)
  const showSide = usePlanner((s) => s.showSide)
  const showSplat = usePlanner((s) => s.showSplat)
  const showGrid = usePlanner((s) => s.showGrid)
  const splatAlign = usePlanner((s) => s.splatAlign)
  const splatCatalog = usePlanner((s) => s.splatCatalog)
  const splatFile = usePlanner((s) => s.splatFile)
  const splatUpload = usePlanner((s) => s.splatUpload)
  const splatLabel = usePlanner((s) => s.splatLabel)
  const ground = usePlanner((s) => s.ground)
  const roof = usePlanner((s) => s.roof)
  const floor = usePlanner((s) => s.floor)
  const floorNodes = usePlanner((s) => s.floorNodes)
  const floorOutlineEdited = usePlanner((s) => s.floorOutlineEdited)
  const floorHandles = usePlanner((s) => s.floorHandles)
  const frontZone = usePlanner((s) => s.frontZone)
  const sideZone = usePlanner((s) => s.sideZone)
  const cabinetColor = usePlanner((s) => s.cabinetColor)
  const counterColor = usePlanner((s) => s.counterColor)
  const groutMm = usePlanner((s) => s.groutMm)
  const groutColor = usePlanner((s) => s.groutColor)
  const tileHeightMm = usePlanner((s) => s.tileHeightMm)
  const tileId = usePlanner((s) => s.tileId)
  const tileUploads = usePlanner((s) => s.tileUploads)
  const tilePackages = usePlanner((s) => s.tilePackages)
  const tilePackagesReady = usePlanner((s) => s.tilePackagesReady)
  const hour = usePlanner((s) => s.hour)
  const view = usePlanner((s) => s.view)
  const presets = usePlanner((s) => s.userPresets)
  const status = usePlanner((s) => s.status)
  const [presetName, setPresetName] = useState('My layout')
  const glbInput = useRef<HTMLInputElement>(null)
  const [libraryModels, setLibraryModels] = useState<string[]>([])
  useEffect(() => {
    let cancelled = false
    fetch('/models/index.json')
      .then((res) => (res.ok ? res.json() : { files: [] }))
      .then((data: { files?: unknown }) => {
        if (cancelled) return
        const files = Array.isArray(data.files)
          ? data.files.filter((name): name is string => typeof name === 'string' && name.toLowerCase().endsWith('.glb') && !name.includes('/') && !name.includes('..'))
          : []
        setLibraryModels(files)
      })
      .catch(() => {
        if (!cancelled) setLibraryModels([])
      })
    return () => {
      cancelled = true
    }
  }, [])
  const jsonInput = useRef<HTMLInputElement>(null)
  const splatInput = useRef<HTMLInputElement>(null)
  const tileInput = useRef<HTMLInputElement>(null)
  const selected = items.find((item) => item.id === selectedId) ?? null
  const sun = sunAngles(hour)
  const planes = { ground, roof, floor }
  const outerSoffit = roofHeight(roof.depth, roof)
  const rise = outerSoffit - roof.wallHeight
  const newFloor = floorSize(ground, floor)
  const strip = frontZonePlacement(ground, floor, frontZone)
  const selectedPackage = tilePackages.find((tile) => tile.id === tileId) ?? null
  const tileName =
    BUILTIN_TILES.find((tile) => tile.id === tileId)?.name ??
    tileUploads.find((tile) => tile.id === tileId)?.name ??
    selectedPackage?.name ??
    'Tile'
  const selectedTile = tileUploads.find((tile) => tile.id === tileId) ?? null
  const activeMaps: TileMapKind[] = selectedPackage
    ? TILE_MAP_KINDS.filter((kind) => selectedPackage.maps[kind])
    : selectedTile
      ? TILE_MAP_KINDS.filter((kind) => selectedTile.maps[kind])
      : []

  return (
    <aside className="sidebar">
      <header className="brand">
        <p className="eyebrow">Outdoor planner</p>
        <h1>Patio</h1>
        <p className="lede">The splat is the room. Planes are guides. 1 unit is 1 m.</p>
      </header>

      <section>
        <h2>Gaussian splat</h2>
        <p className="note splat-name" data-testid="splat-label">
          {splatLabel}
        </p>
        <label className="check">
          <input data-testid="show-splat" type="checkbox" checked={showSplat} onChange={(e) => actions.setShowSplat(e.target.checked)} />
          Show splat
        </label>
        <button type="button" className="wide" data-testid="splat-upload" onClick={() => splatInput.current?.click()}>
          Load splat
        </button>
        <input
          ref={splatInput}
          data-testid="splat-file"
          type="file"
          accept=".ply,.splat"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            actions.loadSplatFile(file)
          }}
        />
        {splatCatalog.length > 0 && (
          <label className="field">
            Folder
            <select data-testid="splat-folder" value={splatUpload ? '' : splatFile ?? ''} onChange={(e) => actions.chooseSplatFile(e.target.value)}>
              {splatUpload && <option value="">Upload in use</option>}
              {splatCatalog.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {splatUpload && (
          <button type="button" className="ghost" onClick={() => actions.clearSplatUpload()}>
            Clear upload
          </button>
        )}
        <p className="note">Load a .ply or .splat here. It stays on this computer. Show splat hides the scan and leaves it loaded. Pose is position, rotation in degrees, and one scale.</p>
        <div className="grid3">
          <NumberField label="X" testId="align-x" step={0.1} value={splatAlign.x} onChange={(x) => actions.setSplatAlign({ x })} />
          <NumberField label="Y" testId="align-y" step={0.1} value={splatAlign.y} onChange={(y) => actions.setSplatAlign({ y })} />
          <NumberField label="Z" testId="align-z" step={0.1} value={splatAlign.z} onChange={(z) => actions.setSplatAlign({ z })} />
        </div>
        <div className="grid3">
          <NumberField label="Rot X (°)" testId="align-rot-x" step={0.1} value={splatAlign.rotXDeg} onChange={(rotXDeg) => actions.setSplatAlign({ rotXDeg })} />
          <NumberField label="Rot Y (°)" testId="align-rot-y" step={0.1} value={splatAlign.rotYDeg} onChange={(rotYDeg) => actions.setSplatAlign({ rotYDeg })} />
          <NumberField label="Rot Z (°)" testId="align-rot-z" step={0.1} value={splatAlign.rotZDeg} onChange={(rotZDeg) => actions.setSplatAlign({ rotZDeg })} />
        </div>
        <NumberField label="Scale" testId="align-scale" step={0.05} min={0.05} max={20} value={splatAlign.scale} onChange={(scale) => actions.setSplatAlign({ scale })} />
        <label className="check">
          <input data-testid="align-flip" type="checkbox" checked={splatAlign.flipUpright} onChange={(e) => actions.setSplatAlign({ flipUpright: e.target.checked })} />
          Flip upright
        </label>
        <AlignmentLibrary />
      </section>

      <section>
        <h2>Planes</h2>
        <p className="note">Choose where the next piece sticks. Each plane below has its own size. Show and hide choices are kept in this browser.</p>
        <div className="row">
          {PLANES.map((plane) => (
            <button key={plane.id} type="button" data-testid={`plane-${plane.id}`} className={activePlane === plane.id ? 'on' : ''} onClick={() => actions.setActivePlane(plane.id)}>
              {plane.label}
            </button>
          ))}
        </div>

        <div className="plane-group" data-testid="plane-group-ground">
          <h3>Reference ground</h3>
          <p className="note">Match this rectangle to the floor in the splat. Changing its size does not move pieces already placed.</p>
          <div className="grid2">
            <NumberField label="Width (m)" testId="ground-width" digits={2} step={0.1} min={2} max={40} value={ground.width} onChange={(width) => actions.setGround({ width })} />
            <NumberField label="Depth (m)" testId="ground-depth" digits={2} step={0.1} min={1} max={30} value={ground.depth} onChange={(depth) => actions.setGround({ depth })} />
          </div>
          <div className="grid2">
            <NumberField label="Pitch (°)" testId="ground-pitch" step={0.1} min={-12} max={12} value={ground.pitchDeg} onChange={(pitchDeg) => actions.setGround({ pitchDeg })} />
            <NumberField label="Roll (°)" testId="ground-roll" step={0.1} min={-12} max={12} value={ground.rollDeg} onChange={(rollDeg) => actions.setGround({ rollDeg })} />
          </div>
          <label className="check">
            <input data-testid="guide-ground" type="checkbox" checked={showGround} onChange={(e) => actions.setGuide('ground', e.target.checked)} />
            Show reference ground · {ground.width.toFixed(2)} × {ground.depth.toFixed(2)} m
          </label>
        </div>

        <div className="plane-group" data-testid="plane-group-floor">
          <h3>New floor</h3>
          <p className="note">Positive left, right, and front grow this floor past the reference. Negative pulls that edge in. Tiles sit only here. Height and pitch carry pieces with the floor. Size changes leave them where they are.</p>
          <div className="grid3">
            <NumberField label="Left (m)" testId="floor-left" digits={2} step={0.05} min={-20} max={20} value={floor.left} onChange={(left) => actions.setFloor({ left })} />
            <NumberField label="Right (m)" testId="floor-right" digits={2} step={0.05} min={-20} max={20} value={floor.right} onChange={(right) => actions.setFloor({ right })} />
            <NumberField label="Front (m)" testId="floor-front" digits={2} step={0.05} min={-20} max={20} value={floor.front} onChange={(front) => actions.setFloor({ front })} />
          </div>
          <div className="grid2">
            <NumberField label="Height (m)" testId="floor-height" digits={2} step={0.01} min={-1.5} max={1.5} value={floor.height} onChange={(height) => actions.setFloor({ height })} />
            <NumberField label="Floor pitch (°)" testId="floor-pitch" step={0.1} min={-12} max={12} value={floor.pitchDeg} onChange={(pitchDeg) => actions.setFloor({ pitchDeg })} />
          </div>
          <label className="check">
            <input data-testid="show-floor" type="checkbox" checked={showFloor} onChange={(e) => actions.setShowFloor(e.target.checked)} />
            Show new floor
          </label>
          <NumberField
            label="Grass mask height (m)"
            testId="clip-height"
            digits={2}
            step={0.05}
            min={0}
            max={3}
            value={floor.clipHeight}
            onChange={(clipHeight) => actions.setFloor({ clipHeight })}
          />
          <p className="note">Hides splat points above the tiles, the front strip, and the left zone, and anything under those footprints. It does not draw on furniture, cabinets, lights, fans, or models.</p>
          <p className="note" data-testid="floor-size">
            New floor {newFloor.width.toFixed(2)} × {newFloor.depth.toFixed(2)} m, {floor.height.toFixed(2)} m above the reference back edge.
            {floorOutlineEdited ? ' Tiles follow the dragged outline.' : ' Tiles fill this rectangle until a node is dragged.'}
          </p>
          <div className="row">
            {floorHandles ? (
              <>
                <button type="button" data-testid="add-floor-node" onClick={() => actions.addFloorNode()}>
                  Add floor node
                </button>
                <button type="button" data-testid="delete-floor-node" onClick={() => actions.deleteFloorNode()}>
                  Delete node
                </button>
                <button type="button" data-testid="floor-nodes-done" onClick={() => actions.finishFloorOutline()}>
                  Done
                </button>
              </>
            ) : (
              <button type="button" data-testid="edit-floor-nodes" onClick={() => actions.showFloorHandles()}>
                {floorNodes.length === 0 ? 'Add floor nodes' : 'Edit floor nodes'}
              </button>
            )}
            {(floorNodes.length > 0 || floorOutlineEdited) && (
              <button type="button" className="ghost" data-testid="reset-floor-outline" onClick={() => actions.resetFloorOutline()}>
                Reset outline
              </button>
            )}
          </div>
          <p className="note">Add floor nodes puts a handle on each corner. Drag a handle in the floor plane and the tiles fill that shape. Click a handle, then Delete node, to remove it. A shape keeps at least three nodes. Done hides the handles and keeps the outline.</p>
          <h3>Front strip</h3>
          <p className="note">Along the near edge, opposite the wall. It starts at half the floor width and 30 cm past the tiles. The corner you set is the far right, furthest from the wall. Width grows to the left from there. Depth grows toward the wall. Grass, fake turf, river cobble, crushed granite, or an upload, separate from the tile package.</p>
          <label className="check">
            <input data-testid="show-strip" type="checkbox" checked={showStrip} onChange={(e) => actions.setShowStrip(e.target.checked)} />
            Show front strip
          </label>
          <div className="grid2">
            <NumberField label="Far right corner (m)" testId="strip-x" digits={2} step={0.05} min={-30} max={50} value={strip.rightX} onChange={(x) => actions.setFrontZone({ x })} />
            <NumberField label="Corner from wall (m)" testId="strip-z" digits={2} step={0.05} min={-5} max={40} value={strip.outerZ} onChange={(z) => actions.setFrontZone({ z })} />
          </div>
          <div className="grid2">
            <NumberField label="Strip width (m)" testId="strip-width" digits={2} step={0.05} min={0.3} max={40} value={strip.width} onChange={(width) => actions.setFrontZone({ width })} />
            <NumberField label="Strip depth (m)" testId="strip-depth" digits={2} step={0.05} min={0.05} max={8} value={strip.depth} onChange={(depth) => actions.setFrontZone({ depth })} />
          </div>
          <div className="texture-row">
            {ZONE_TEXTURE_IDS.map((id) => (
              <button key={id} type="button" data-testid={`strip-${id}`} className={strip.texture === id ? 'on' : ''} onClick={() => actions.setFrontZone({ texture: id })}>
                {ZONE_MATERIALS[id].label}
              </button>
            ))}
          </div>
          <label className="file">
            Upload strip texture
            <input
              data-testid="strip-upload"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) actions.setFrontZoneUpload(file)
                e.target.value = ''
              }}
            />
          </label>
          <h3>Left zone</h3>
          <p className="note">Its own shape under the tiles, separate from the tile handles. Drag its nodes to reshape it. Click a handle, then Delete node, to remove it. Done hides the handles and keeps the shape. Grass, fake turf, river cobble, crushed granite, or an upload, same choices as the strip.</p>
          <label className="check">
            <input data-testid="show-side" type="checkbox" checked={showSide} onChange={(e) => actions.setShowSide(e.target.checked)} />
            Show left zone
          </label>
          <div className="row">
            {sideZone.handles ? (
              <>
                <button type="button" data-testid="add-side-node" onClick={() => actions.addSideNode()}>
                  Add left node
                </button>
                <button type="button" data-testid="delete-side-node" onClick={() => actions.deleteSideNode()}>
                  Delete node
                </button>
                <button type="button" data-testid="side-nodes-done" onClick={() => actions.finishSideOutline()}>
                  Done
                </button>
              </>
            ) : (
              <button type="button" data-testid="edit-side-zone" onClick={() => actions.showSideHandles()}>
                {sideZone.nodes.length === 0 ? 'Edit left zone' : 'Edit left nodes'}
              </button>
            )}
            {(sideZone.nodes.length > 0 || sideZone.edited) && (
              <button type="button" className="ghost" data-testid="reset-side-outline" onClick={() => actions.resetSideOutline()}>
                Reset left zone
              </button>
            )}
          </div>
          <div className="texture-row">
            {ZONE_TEXTURE_IDS.map((id) => (
              <button key={id} type="button" data-testid={`side-${id}`} className={sideZone.texture === id ? 'on' : ''} onClick={() => actions.setSideZone({ texture: id })}>
                {ZONE_MATERIALS[id].label}
              </button>
            ))}
          </div>
          <label className="file">
            Upload left zone texture
            <input
              data-testid="side-upload"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) actions.setSideUpload(file)
                e.target.value = ''
              }}
            />
          </label>
        </div>

        <div className="plane-group" data-testid="plane-group-wall">
          <h3>Wall</h3>
          <p className="note">The house wall spans the reference width and rises to the ceiling height at the wall.</p>
          <label className="check">
            <input data-testid="guide-wall" type="checkbox" checked={showWall} onChange={(e) => actions.setGuide('wall', e.target.checked)} />
            Show wall
          </label>
        </div>

        <div className="plane-group" data-testid="plane-group-ceiling">
          <h3>Ceiling</h3>
          <p className="note">Width and depth belong to the ceiling. Changing its size does not move pieces. Fans and lights follow its height and slope. Changing the floor does not resize it.</p>
          <div className="grid2">
            <NumberField label="Width (m)" testId="roof-width" digits={2} step={0.1} min={1} max={40} value={roof.width} onChange={(width) => actions.setRoof({ width })} />
            <NumberField label="Depth (m)" testId="roof-depth" digits={2} step={0.1} min={1} max={30} value={roof.depth} onChange={(depth) => actions.setRoof({ depth })} />
          </div>
          <div className="grid2">
            <NumberField label="Height at wall (m)" testId="roof-height" digits={2} step={0.01} min={1.5} max={8} value={roof.wallHeight} onChange={(wallHeight) => actions.setRoof({ wallHeight })} />
            <NumberField label="Slope (°)" testId="roof-slope" step={0.1} min={-10} max={30} value={roof.slopeDeg} onChange={(slopeDeg) => actions.setRoof({ slopeDeg })} />
          </div>
          <p className="note" data-testid="ceiling-size">
            Ceiling {roof.width.toFixed(2)} × {roof.depth.toFixed(2)} m. {roof.wallHeight.toFixed(2)} m at the wall and {outerSoffit.toFixed(2)} m at the outer edge.
          </p>
          <label className="check">
            <input data-testid="guide-roof" type="checkbox" checked={showRoof} onChange={(e) => actions.setGuide('roof', e.target.checked)} />
            Show ceiling · {roof.slopeDeg.toFixed(1)}°
          </label>
        </div>

        <button type="button" className="ghost" data-testid="reset-planes" onClick={() => actions.resetPlanes()}>
          Reset planes
        </button>
        <label className="check">
          <input data-testid="show-grid" type="checkbox" checked={showGrid} onChange={(e) => actions.setGrid(e.target.checked)} />
          1 m grid
        </label>
      </section>

      <section>
        <h2>Floor tiles</h2>
        <p className="note" data-testid="tile-packages">
          {tilePackagesReady ? `${tilePackages.length} packages from public/textures/tiles` : 'Loading tile packages…'}
        </p>
        <div className="packages">
          {tilePackages.map((pkg) => (
            <button
              key={pkg.id}
              type="button"
              data-testid="tile-package"
              data-tile-id={pkg.id}
              className={tileId === pkg.id ? 'on' : ''}
              aria-pressed={tileId === pkg.id}
              onClick={() => actions.setTile(pkg.id)}
            >
              <strong>{pkg.name}</strong>
              <span>
                {pkg.company ? `${pkg.company} · ` : ''}
                {pkg.widthM.toFixed(2)} × {pkg.heightM.toFixed(2)} m · {TILE_MAP_KINDS.filter((kind) => pkg.maps[kind]).map((kind) => TILE_MAP_LABEL[kind]).join(', ')}
              </span>
            </button>
          ))}
        </div>
        <p className="note" data-testid="tile-current">
          Showing {tileName}
          {selectedPackage ? `, scaled from its metadata (${selectedPackage.widthM.toFixed(2)} × ${selectedPackage.heightM.toFixed(2)} m).` : '. 60 cm tiles on the new floor only.'}
          {activeMaps.length ? ` Maps: ${activeMaps.map((kind) => TILE_MAP_LABEL[kind]).join(', ')}.` : ''}
        </p>
        <div className="swatches">
          {BUILTIN_TILES.map((tile) => (
            <button
              key={tile.id}
              type="button"
              data-testid={`tile-${tile.id}`}
              className={tileId === tile.id ? 'swatch on' : 'swatch'}
              style={{ background: tile.color }}
              aria-label={tile.name}
              aria-pressed={tileId === tile.id}
              onClick={() => actions.setTile(tile.id)}
            />
          ))}
          {tileUploads.map((tile) => (
            <span key={tile.id} className="tile-tools">
              <button
                type="button"
                data-testid="tile-upload"
                className={tileId === tile.id ? 'swatch on' : 'swatch'}
                style={{ backgroundImage: tile.maps.map ? `url(${tile.maps.map.url})` : undefined, backgroundColor: '#cfc8bc' }}
                aria-label={tile.name}
                aria-pressed={tileId === tile.id}
                onClick={() => actions.setTile(tile.id)}
              />
              <button type="button" className="icon" aria-label={`Remove ${tile.name}`} onClick={() => actions.removeTileUpload(tile.id)}>
                ×
              </button>
            </span>
          ))}
        </div>
        <button type="button" className="wide" data-testid="tile-upload-button" onClick={() => tileInput.current?.click()}>
          Upload tile maps
        </button>
        <input
          ref={tileInput}
          data-testid="tile-file"
          type="file"
          accept={TILE_IMAGE_ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            const files = e.target.files ? [...e.target.files] : []
            e.target.value = ''
            if (!files.length) return
            actions.addTileFiles(files)
          }}
        />
        {selectedTile && (
          <div className="grid2">
            {TILE_MAP_KINDS.map((kind) => (
              <label key={kind} className="field">
                {TILE_MAP_LABEL[kind]}
                <input
                  data-testid={`tile-map-${kind}`}
                  type="file"
                  accept={TILE_IMAGE_ACCEPT}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file || !selectedTile) return
                    actions.assignTileMap(selectedTile.id, kind, file)
                  }}
                />
                <span className="note">{selectedTile.maps[kind]?.name ?? 'None'}</span>
              </label>
            ))}
          </div>
        )}
        <div className="grid2">
          <NumberField label="Grout (mm)" testId="grout-mm" step={0.5} min={0} max={30} value={groutMm} onChange={(mm) => actions.setGrout({ groutMm: mm })} />
          <label className="field">
            Grout color
            <input data-testid="grout-color" type="color" value={groutColor} onChange={(e) => actions.setGrout({ groutColor: e.target.value })} />
          </label>
        </div>
        <NumberField label="Height (mm)" testId="tile-height" step={0.5} min={0} max={20} value={tileHeightMm} onChange={(mm) => actions.setTileHeight(mm)} />
        <p className="note">
          Grout stays in the gap. One photo is a color swatch. Several files named Color, Normal, Roughness, Metallic, AO, and Displacement become one tile. From Lightbeans, enable Corona in the download popup. PNG, JPEG, and WebP. Images stay in this session.
        </p>
      </section>

      <section>
        <h2>Furniture</h2>
        <div className="grid2">
          <label className="field">
            Cabinet color
            <input data-testid="cabinet-color" type="color" value={cabinetColor} onChange={(e) => actions.setFinishes({ cabinetColor: e.target.value })} />
          </label>
          <label className="field">
            Countertop color
            <input data-testid="counter-color" type="color" value={counterColor} onChange={(e) => actions.setFinishes({ counterColor: e.target.value })} />
          </label>
        </div>
        <p className="note" data-testid="cabinet-snap">
          One cabinet color and one countertop color. Cabinets snap every 0.2 m so 60 cm and 80 cm units meet. They stay level, and the whole run shares one height: the highest floor point under any of them.
        </p>
        <div className="catalog">
          {CATALOG.map((type) => (
            <button key={type} type="button" data-testid={`spawn-${type}`} onClick={() => actions.spawn(type)}>
              {TYPE_LABEL[type]}
            </button>
          ))}
        </div>
        <div className="catalog" data-testid="library-models">
          {libraryModels.map((file) => (
            <button
              key={file}
              type="button"
              data-testid="library-model"
              data-model={file}
              onClick={() => actions.spawn('custom', { modelUrl: libraryModelUrl(file), modelName: file })}
            >
              {file.replace(/\.glb$/i, '')}
            </button>
          ))}
        </div>
        <button type="button" className="wide" onClick={() => glbInput.current?.click()}>
          Upload .glb model
        </button>
        <input
          ref={glbInput}
          type="file"
          accept=".glb,.gltf,model/gltf-binary"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            actions.spawn('custom', { modelUrl: URL.createObjectURL(file), modelName: file.name })
          }}
        />
        <p className="note" data-testid="transform-tool">
          Move and rotate are one tool. Arrows slide the piece and the ring turns it.
        </p>
        <label className="check">
          <input type="checkbox" checked={snap} onChange={(e) => actions.setSnap(e.target.checked)} />
          Snap
        </label>
        <label className="field">
          Move snap
          <select value={snapSize} onChange={(e) => actions.setSnapSize(Number(e.target.value))}>
            <option value={0.1}>0.10 m</option>
            <option value={0.25}>0.25 m</option>
            <option value={0.5}>0.50 m</option>
          </select>
        </label>
        <p className="note">Click a piece to select it, then drag it or use the gizmo. A click on an unselected piece only selects it, and dragging the view over it does not move it. Floor pieces ride the new floor’s height and pitch. A floor model can stay level on the low side of the slope. Changing the size of the floor, the reference, or the ceiling leaves them where they are. Fans and lights follow the ceiling height and slope. A fan stays plumb. A ceiling light sits flush on the slope. Cabinets stay level with each other.</p>
      </section>

      <section>
        <h2>In the scene</h2>
        {items.length === 0 && <p className="note">Nothing placed yet.</p>}
        <ul className="items">
          {items.map((item) => {
            const world = pieceWorld(item, items, planes)
            return (
              <li key={item.id}>
                <button type="button" className={item.id === selectedId ? 'on' : ''} onClick={() => actions.select(item.id)}>
                  <strong>{item.name}</strong>
                  <span data-testid="item-world">
                    {world[0].toFixed(2)}, {world[1].toFixed(2)}, {world[2].toFixed(2)} m · {item.plane}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {selected && (
          <SelectedFields item={selected} snap={snap} />
        )}
        {items.length > 0 && (
          <button type="button" className="ghost" onClick={() => actions.clear()}>
            Clear all
          </button>
        )}
      </section>

      <section>
        <h2>Layouts</h2>
        <div className="presets">
          {BUILTIN_PRESETS.map((preset) => (
            <button key={preset.id} type="button" onClick={() => actions.loadBuiltin(preset.id)}>
              <strong>{preset.name}</strong>
              <span>{preset.blurb}</span>
            </button>
          ))}
          {presets.map((preset) => (
            <div key={preset.id} className="preset-row">
              <button type="button" onClick={() => actions.loadUser(preset.id)}>
                <strong>{preset.name}</strong>
                <span>Saved in this browser</span>
              </button>
              <button type="button" className="icon" onClick={() => actions.deleteUserPreset(preset.id)} aria-label={`Delete ${preset.name}`}>
                ×
              </button>
            </div>
          ))}
        </div>
        <label className="field">
          Preset name
          <input value={presetName} onChange={(e) => setPresetName(e.target.value)} />
        </label>
        <div className="row">
          <button type="button" onClick={() => actions.saveUserPreset(presetName)}>
            Save
          </button>
          <button type="button" onClick={() => actions.exportJson()}>
            Export JSON
          </button>
          <button type="button" onClick={() => jsonInput.current?.click()}>
            Import JSON
          </button>
        </div>
        <input
          ref={jsonInput}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              actions.importJson(await file.text())
            } catch (err) {
              actions.setStatus(err instanceof Error ? err.message : 'Could not import JSON')
            }
          }}
        />
      </section>

      <section>
        <h2>Daylight</h2>
        <label className="field">
          Time of day · {formatHour(hour)}
          <input type="range" min={6} max={18} step={0.25} value={hour} onChange={(e) => actions.setHour(Number(e.target.value))} />
        </label>
        <p className="note">
          Sun elevation {sun.elevDeg.toFixed(0)}°, azimuth {sun.azDeg.toFixed(0)}° (0° is from the yard). The ceiling rises {roof.slopeDeg.toFixed(1)}° toward +Z, about {rise.toFixed(2)} m over {roof.depth.toFixed(1)} m.
        </p>
        <div className="row">
          <button type="button" className={view === 'orbit' ? 'on' : ''} onClick={() => actions.setView('orbit')}>
            Orbit
          </button>
          <button type="button" className={view === 'walk' ? 'on' : ''} onClick={() => actions.setView('walk')}>
            Walk
          </button>
          <button type="button" className={view === 'top' ? 'on' : ''} onClick={() => actions.setView('top')}>
            Top
          </button>
        </div>
        <p className="note">Walk keeps the eye 1.7 m above the new floor, including its height and pitch. WASD or arrow keys. Click the view to look around.</p>
      </section>

      {status && (
        <section>
          <p className="status">{status}</p>
        </section>
      )}
    </aside>
  )
}

function SelectedFields({ item, snap }: { item: FurnitureItem; snap: boolean }) {
  const ground = usePlanner((s) => s.ground)
  const roof = usePlanner((s) => s.roof)
  const floor = usePlanner((s) => s.floor)
  const items = usePlanner((s) => s.items)
  const world = pieceWorld(item, items, { ground, roof, floor })
  return (
    <div className="selected">
      <NumberField
        label="X along the wall"
        testId="selected-x"
        step={0.1}
        value={item.position[0]}
        onChange={(x) => actions.updateItem(item.id, { position: [x, item.position[1], item.position[2]] })}
      />
      <NumberField
        label="Y height"
        testId="selected-y"
        step={0.1}
        value={world[1]}
        disabled={item.plane === 'ground'}
        onChange={(y) => actions.updateItem(item.id, { position: [item.position[0], y, item.position[2]] }, { prefer: 'y' })}
      />
      <NumberField
        label="Z out from the wall"
        testId="selected-z"
        step={0.1}
        value={item.position[2]}
        disabled={item.plane === 'wall'}
        onChange={(z) => actions.updateItem(item.id, { position: [item.position[0], item.position[1], z] })}
      />
      <NumberField
        label="Rotation"
        step={snap ? 15 : 1}
        value={(item.rotationY * 180) / Math.PI}
        onChange={(deg) => actions.updateItem(item.id, { rotationY: (deg * Math.PI) / 180 })}
      />
      {item.type === 'custom' && (
        <NumberField
          label="Model scale"
          testId="model-scale"
          digits={2}
          step={0.05}
          min={0.05}
          max={50}
          value={item.modelScale ?? 1}
          onChange={(modelScale) => actions.updateItem(item.id, { modelScale })}
        />
      )}
      {item.type === 'custom' && item.plane === 'ground' && (
        <label className="check">
          <input data-testid="stay-level" type="checkbox" checked={Boolean(item.stayLevel)} onChange={(e) => actions.setStayLevel(item.id, e.target.checked)} />
          Stay level on the low side
        </label>
      )}
      <button type="button" className="danger" onClick={() => actions.remove(item.id)}>
        Delete selected
      </button>
    </div>
  )
}

function AlignmentLibrary() {
  const alignments = usePlanner((s) => s.alignments)
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const ordered = [...alignments].reverse()

  return (
    <>
      <label className="field">
        Alignment name
        <input data-testid="align-name" value={name} placeholder="Morning scan" onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="row">
        <button type="button" data-testid="save-align" onClick={() => actions.saveAlignment(name)}>
          Save alignment
        </button>
        <button type="button" onClick={() => actions.resetSplatAlign()}>
          Reset pose
        </button>
      </div>
      <p className="note">Each save keeps the pose, the reference ground, the new floor, and the ceiling for that file name. The splat file itself is not stored.</p>
      {ordered.length === 0 && <p className="note">No saved alignments yet.</p>}
      <div className="align-list">
        {ordered.map((record) => (
          <AlignmentRow
            key={record.id}
            record={record}
            editing={editing === record.id}
            draft={draft}
            onDraft={setDraft}
            onStartEdit={() => {
              setEditing(record.id)
              setDraft(record.name)
            }}
            onCancel={() => setEditing(null)}
            onCommit={() => {
              actions.renameAlignment(record.id, draft)
              setEditing(null)
            }}
          />
        ))}
      </div>
    </>
  )
}

function AlignmentRow({
  record,
  editing,
  draft,
  onDraft,
  onStartEdit,
  onCancel,
  onCommit,
}: {
  record: AlignmentRecord
  editing: boolean
  draft: string
  onDraft: (value: string) => void
  onStartEdit: () => void
  onCancel: () => void
  onCommit: () => void
}) {
  return (
    <div className="preset-row">
      {editing ? (
        <input
          data-testid="align-rename"
          value={draft}
          aria-label={`Rename ${record.name}`}
          onChange={(e) => onDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onCommit()
            if (e.key === 'Escape') onCancel()
          }}
        />
      ) : (
        <button type="button" data-testid="align-restore" onClick={() => actions.restoreAlignment(record.id)}>
          <strong>{record.name}</strong>
          <span>
            {formatSaved(record.savedAt)}
            {record.fileName !== 'unsaved' ? ` · ${record.fileName}` : ''}
          </span>
        </button>
      )}
      {editing ? (
        <button type="button" className="icon" aria-label={`Save name ${draft}`} onClick={onCommit}>
          ✓
        </button>
      ) : (
        <button type="button" className="icon" aria-label={`Rename ${record.name}`} onClick={onStartEdit}>
          ✎
        </button>
      )}
      <button type="button" className="icon" aria-label={`Delete ${record.name}`} onClick={() => actions.deleteAlignment(record.id)}>
        ×
      </button>
    </div>
  )
}

function NumberField({
  label,
  value,
  onChange,
  step,
  min,
  max,
  testId,
  disabled,
  digits,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  step: number
  min?: number
  max?: number
  testId?: string
  disabled?: boolean
  digits?: number
}) {
  const [focused, setFocused] = useState(false)
  const [text, setText] = useState('')
  const formatted = digits != null ? value.toFixed(digits) : String(roundInput(value))
  return (
    <label className="field">
      {label}
      <input
        data-testid={testId}
        type="number"
        step={step}
        min={min}
        max={max}
        disabled={disabled}
        value={focused ? text : formatted}
        onFocus={() => {
          setFocused(true)
          setText(formatted)
        }}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          setText(e.target.value)
          const next = Number(e.target.value)
          if (!Number.isFinite(next)) return
          onChange(next)
        }}
      />
    </label>
  )
}

function roundInput(n: number) {
  return Math.round(n * 100) / 100
}

function formatSaved(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
