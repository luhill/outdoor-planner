import { useRef, useState } from 'react'
import { formatHour, sunAngles } from '../calib'
import { BUILTIN_PRESETS } from '../presets'
import { actions, exportApi, usePlanner } from '../store'
import { TYPE_LABEL, type FurnitureType } from '../types'

const CATALOG: FurnitureType[] = ['dining', 'lounge', 'kitchen', 'planter', 'firepit']

export function Sidebar() {
  const items = usePlanner((s) => s.items)
  const selectedId = usePlanner((s) => s.selectedId)
  const mode = usePlanner((s) => s.transformMode)
  const snap = usePlanner((s) => s.snap)
  const snapSize = usePlanner((s) => s.snapSize)
  const showOverlay = usePlanner((s) => s.showOverlay)
  const overlayOpacity = usePlanner((s) => s.overlayOpacity)
  const showGrid = usePlanner((s) => s.showGrid)
  const hour = usePlanner((s) => s.hour)
  const view = usePlanner((s) => s.view)
  const presets = usePlanner((s) => s.userPresets)
  const status = usePlanner((s) => s.status)
  const [presetName, setPresetName] = useState('My layout')
  const glbInput = useRef<HTMLInputElement>(null)
  const jsonInput = useRef<HTMLInputElement>(null)
  const selected = items.find((item) => item.id === selectedId) ?? null
  const sun = sunAngles(hour)

  return (
    <aside className="sidebar">
      <header className="brand">
        <p className="eyebrow">Outdoor planner</p>
        <h1>Patio</h1>
        <p className="lede">Flyover pergola, 16.7 × 5.0 m, 5° up toward the yard. 1 square = 1 m.</p>
      </header>

      <section>
        <h2>Ground</h2>
        <label className="check">
          <input type="checkbox" checked={showOverlay} onChange={(e) => actions.setOverlay(e.target.checked)} />
          Satellite overlay
        </label>
        <label className="field">
          Overlay opacity
          <input
            type="range"
            min={0.25}
            max={1}
            step={0.05}
            value={overlayOpacity}
            onChange={(e) => actions.setOverlayOpacity(Number(e.target.value))}
            disabled={!showOverlay}
          />
        </label>
        <p className="note">The white rectangle in the photo is the demolished cover, about 2.9 m deep. The 3D roof is the new 5 m flyover.</p>
        <label className="check">
          <input type="checkbox" checked={showGrid} onChange={(e) => actions.setGrid(e.target.checked)} />
          1 m grid
        </label>
      </section>

      <section>
        <h2>Furniture</h2>
        <div className="catalog">
          {CATALOG.map((type) => (
            <button key={type} type="button" onClick={() => actions.spawn(type)}>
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
        <p className="note">Drag a piece on the ground, or use the arrows. Rotation is around vertical only. Rotation snap is 15°.</p>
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
                  {item.position[0].toFixed(2)}, {item.position[2].toFixed(2)} m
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
                type="number"
                step={0.1}
                value={roundInput(selected.position[0])}
                onChange={(e) =>
                  actions.updateItem(selected.id, {
                    position: [Number(e.target.value), 0, selected.position[2]],
                  })
                }
              />
            </label>
            <label className="field">
              Z out from the wall
              <input
                type="number"
                step={0.1}
                value={roundInput(selected.position[2])}
                onChange={(e) =>
                  actions.updateItem(selected.id, {
                    position: [selected.position[0], 0, Number(e.target.value)],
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
        <p className="note">Exports the pergola and the furniture. The house and satellite stay in the planner.</p>
        {status && <p className="status">{status}</p>}
      </section>
    </aside>
  )
}

function roundInput(n: number) {
  return Math.round(n * 100) / 100
}
