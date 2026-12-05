import { useRef, useState } from 'react'
import { formatHour, sunAngles } from '../calib'
import { roofHeight } from '../planes'
import { BUILTIN_PRESETS } from '../presets'
import { actions, exportApi, usePlanner } from '../store'
import { TYPE_LABEL, type FurnitureType, type SnapPlaneId } from '../types'

const CATALOG: FurnitureType[] = ['dining', 'lounge', 'kitchen', 'cabinet', 'planter', 'firepit', 'fan', 'light']
const PLANES: { id: SnapPlaneId; label: string }[] = [
  { id: 'ground', label: 'Ground' },
  { id: 'wall', label: 'Wall' },
  { id: 'roof', label: 'Roof' },
]

export function Sidebar() {
  const items = usePlanner((s) => s.items)
  const selectedId = usePlanner((s) => s.selectedId)
  const mode = usePlanner((s) => s.transformMode)
  const snap = usePlanner((s) => s.snap)
  const snapSize = usePlanner((s) => s.snapSize)
  const activePlane = usePlanner((s) => s.activePlane)
  const showGround = usePlanner((s) => s.showGround)
  const showWall = usePlanner((s) => s.showWall)
  const showRoof = usePlanner((s) => s.showRoof)
  const showGrid = usePlanner((s) => s.showGrid)
  const splatAlign = usePlanner((s) => s.splatAlign)
  const splatCatalog = usePlanner((s) => s.splatCatalog)
  const splatFile = usePlanner((s) => s.splatFile)
  const splatUpload = usePlanner((s) => s.splatUpload)
  const splatLabel = usePlanner((s) => s.splatLabel)
  const hour = usePlanner((s) => s.hour)
  const view = usePlanner((s) => s.view)
  const presets = usePlanner((s) => s.userPresets)
  const status = usePlanner((s) => s.status)
  const [presetName, setPresetName] = useState('My layout')
  const glbInput = useRef<HTMLInputElement>(null)
  const jsonInput = useRef<HTMLInputElement>(null)
  const splatInput = useRef<HTMLInputElement>(null)
  const selected = items.find((item) => item.id === selectedId) ?? null
  const sun = sunAngles(hour)

  return (
    <aside className="sidebar">
      <header className="brand">
        <p className="eyebrow">Outdoor planner</p>
        <h1>Patio</h1>
        <p className="lede">Flyover pergola, 16.7 × 5.0 m, 5° up toward the yard. 1 unit is 1 m.</p>
      </header>

      <section>
        <h2>Gaussian splat</h2>
        <p className="note splat-name" data-testid="splat-label">
          {splatLabel}
        </p>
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
        <p className="note">Drop a .ply or .splat in public/splats and refresh, or load one here. Spark draws both formats. Alignment is saved in this browser.</p>
        <div className="grid3">
          <label className="field">
            X
            <input data-testid="align-x" type="number" step={0.1} value={roundInput(splatAlign.x)} onChange={(e) => actions.setSplatAlign({ x: Number(e.target.value) })} />
          </label>
          <label className="field">
            Y
            <input data-testid="align-y" type="number" step={0.1} value={roundInput(splatAlign.y)} onChange={(e) => actions.setSplatAlign({ y: Number(e.target.value) })} />
          </label>
          <label className="field">
            Z
            <input data-testid="align-z" type="number" step={0.1} value={roundInput(splatAlign.z)} onChange={(e) => actions.setSplatAlign({ z: Number(e.target.value) })} />
          </label>
        </div>
        <div className="grid2">
          <label className="field">
            Yaw (°)
            <input data-testid="align-yaw" type="number" step={1} value={roundInput(splatAlign.yawDeg)} onChange={(e) => actions.setSplatAlign({ yawDeg: Number(e.target.value) })} />
          </label>
          <label className="field">
            Scale
            <input data-testid="align-scale" type="number" min={0.05} max={20} step={0.05} value={roundInput(splatAlign.scale)} onChange={(e) => actions.setSplatAlign({ scale: Number(e.target.value) })} />
          </label>
        </div>
        <label className="check">
          <input data-testid="align-flip" type="checkbox" checked={splatAlign.flipUpright} onChange={(e) => actions.setSplatAlign({ flipUpright: e.target.checked })} />
          Flip upright
        </label>
        <div className="row">
          <button type="button" data-testid="save-align" onClick={() => actions.saveSplatAlign()}>
            Save alignment
          </button>
          <button type="button" onClick={() => actions.resetSplatAlign()}>
            Reset
          </button>
        </div>
      </section>

      <section>
        <h2>Snap planes</h2>
        <div className="row">
          {PLANES.map((plane) => (
            <button key={plane.id} type="button" data-testid={`plane-${plane.id}`} className={activePlane === plane.id ? 'on' : ''} onClick={() => actions.setActivePlane(plane.id)}>
              {plane.label}
            </button>
          ))}
        </div>
        <label className="check">
          <input data-testid="guide-ground" type="checkbox" checked={showGround} onChange={(e) => actions.setGuide('ground', e.target.checked)} />
          Ground guide · 16.7 × 5.0 m
        </label>
        <label className="check">
          <input data-testid="guide-wall" type="checkbox" checked={showWall} onChange={(e) => actions.setGuide('wall', e.target.checked)} />
          Wall guide
        </label>
        <label className="check">
          <input data-testid="guide-roof" type="checkbox" checked={showRoof} onChange={(e) => actions.setGuide('roof', e.target.checked)} />
          Roof guide · 5°
        </label>
        <label className="check">
          <input type="checkbox" checked={showGrid} onChange={(e) => actions.setGrid(e.target.checked)} />
          1 m grid
        </label>
        <p className="note">
          Soffit is {roofHeight(0).toFixed(2)} m at the wall and {roofHeight(5).toFixed(2)} m at the outer edge. Fans and lights hang from the roof. Cabinets sit on the ground or against the wall. A selected piece follows the plane you pick.
        </p>
      </section>

      <section>
        <h2>Furniture</h2>
        <div className="catalog">
          {CATALOG.map((type) => (
            <button key={type} type="button" data-testid={`spawn-${type}`} onClick={() => actions.spawn(type)}>
              {TYPE_LABEL[type]}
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
        <div className="row">
          <button type="button" className={mode === 'translate' ? 'on' : ''} onClick={() => actions.setTransformMode('translate')}>
            Move
          </button>
          <button type="button" className={mode === 'rotate' ? 'on' : ''} onClick={() => actions.setTransformMode('rotate')}>
            Rotate
          </button>
        </div>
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
        <p className="note">Drag a piece, or use the arrows. Ground moves on X/Z. Wall moves on X/Y. Roof moves on X/Z, and Y slides along the slope. Rotation is around vertical only, in 15° steps when snap is on.</p>
      </section>

      <section>
        <h2>In the scene</h2>
        {items.length === 0 && <p className="note">Nothing placed yet.</p>}
        <ul className="items">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" className={item.id === selectedId ? 'on' : ''} onClick={() => actions.select(item.id)}>
                <strong>{item.name}</strong>
                <span>
                  {item.position[0].toFixed(2)}, {item.position[1].toFixed(2)}, {item.position[2].toFixed(2)} m · {item.plane}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {selected && (
          <div className="selected">
            <label className="field">
              X along the wall
              <input
                data-testid="selected-x"
                type="number"
                step={0.1}
                value={roundInput(selected.position[0])}
                onChange={(e) =>
                  actions.updateItem(selected.id, {
                    position: [Number(e.target.value), selected.position[1], selected.position[2]],
                  })
                }
              />
            </label>
            <label className="field">
              Y height
              <input
                data-testid="selected-y"
                type="number"
                step={0.1}
                disabled={selected.plane === 'ground'}
                value={roundInput(selected.position[1])}
                onChange={(e) =>
                  actions.updateItem(
                    selected.id,
                    { position: [selected.position[0], Number(e.target.value), selected.position[2]] },
                    { prefer: 'y' },
                  )
                }
              />
            </label>
            <label className="field">
              Z out from the wall
              <input
                data-testid="selected-z"
                type="number"
                step={0.1}
                disabled={selected.plane === 'wall'}
                value={roundInput(selected.position[2])}
                onChange={(e) =>
                  actions.updateItem(selected.id, {
                    position: [selected.position[0], selected.position[1], Number(e.target.value)],
                  })
                }
              />
            </label>
            <label className="field">
              Rotation
              <input
                type="number"
                step={snap ? 15 : 1}
                value={roundInput((selected.rotationY * 180) / Math.PI)}
                onChange={(e) => actions.updateItem(selected.id, { rotationY: (Number(e.target.value) * Math.PI) / 180 })}
              />
            </label>
            <button type="button" className="danger" onClick={() => actions.remove(selected.id)}>
              Delete selected
            </button>
          </div>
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
          Sun elevation {sun.elevDeg.toFixed(0)}°, azimuth {sun.azDeg.toFixed(0)}° (0° is from the yard). The roof rises 5° toward +Z, about 0.44 m over 5 m.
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
        <p className="note">Walk keeps the eye at 1.7 m. WASD or arrow keys. Click the view to look around.</p>
      </section>

      <section>
        <button type="button" className="export" onClick={() => exportApi.run?.() ?? actions.setStatus('Scene is still starting')}>
          Export Scene (.GLB)
        </button>
        <p className="note">Exports the pergola and the furniture. The house and the splat stay in the planner.</p>
        {status && <p className="status">{status}</p>}
      </section>
    </aside>
  )
}

function roundInput(n: number) {
  return Math.round(n * 100) / 100
}
