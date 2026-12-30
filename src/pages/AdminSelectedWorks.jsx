
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const PUBLIC_BUCKET = 'mt-industry-published'

const SLOT_KEYS = [
  'homepage_selected_photo_1',
  'homepage_selected_photo_2',
  'homepage_selected_photo_3'
]

const DEFAULT_CROP = {
  crop_x: 50,
  crop_y: 50,
  crop_zoom: 1,
  crop_aspect_ratio: '16:9'
}

const createEmptySlot = (slot_key) => ({
  slot_key,
  media_asset_id: null,
  project_id: null,
  is_published: true,
  ...DEFAULT_CROP
})

const formatOptions = [
  { value: '16:9', label: 'Orizzontale 16:9' },
  { value: '3:2', label: 'Fotografia 3:2' },
  { value: '1:1', label: 'Quadrato 1:1' },
  { value: '4:5', label: 'Verticale 4:5' },
  { value: '9:16', label: 'Verticale 9:16' }
]

export default function AdminSelectedWorks() {
  const [slots, setSlots] = useState(
    SLOT_KEYS.map(createEmptySlot)
  )

  const [media, setMedia] = useState([])
  const [projects, setProjects] = useState([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = async () => {
    setLoading(true)
    setError('')

    const [
      { data: mediaData, error: mediaError },
      { data: projectData, error: projectError },
      { data: slotData, error: slotError }
    ] = await Promise.all([
      supabase
        .from('media_assets')
        .select(`
          id,
          original_filename,
          media_type,
          published_storage_path,
          status
        `)
        .eq('status', 'published')
        .eq('media_type', 'photo')
        .not('published_storage_path', 'is', null)
        .order('created_at', { ascending: false }),

      supabase
        .from('projects')
        .select('id, title, slug, status')
        .eq('status', 'published')
        .order('title', { ascending: true }),

      supabase
        .from('site_media_slots')
        .select(`
          slot_key,
          media_asset_id,
          project_id,
          is_published,
          crop_x,
          crop_y,
          crop_zoom,
          crop_aspect_ratio
        `)
        .in('slot_key', SLOT_KEYS)
    ])

    if (mediaError || projectError || slotError) {
      setError(
        mediaError?.message ||
        projectError?.message ||
        slotError?.message
      )
      setLoading(false)
      return
    }

    const mediaWithUrls = (mediaData || []).map(asset => ({
      ...asset,
      url: supabase.storage
        .from(PUBLIC_BUCKET)
        .getPublicUrl(asset.published_storage_path)
        .data.publicUrl
    }))

    setMedia(mediaWithUrls)
    setProjects(projectData || [])

    const loadedSlots = SLOT_KEYS.map(key => {
      const saved = (slotData || []).find(
        item => item.slot_key === key
      )

      return saved
        ? { ...createEmptySlot(key), ...saved }
        : createEmptySlot(key)
    })

    setSlots(loadedSlots)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const updateSlot = (index, field, value) => {
    setSlots(previous =>
      previous.map((slot, i) =>
        i === index
          ? { ...slot, [field]: value }
          : slot
      )
    )

    setError('')
    setSuccess('')
  }

  const getSelectedMedia = (slot) =>
    media.find(item => item.id === slot.media_asset_id)

  const renderPreview = (slot) => {
    const asset = getSelectedMedia(slot)

    if (!asset) {
      return (
        <div style={{
          aspectRatio: slot.crop_aspect_ratio.replace(':', ' / '),
          background: '#111',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#888',
          fontSize: '12px'
        }}>
          NESSUNA FOTOGRAFIA SELEZIONATA
        </div>
      )
    }

    return (
      <div style={{
        width: '100%',
        aspectRatio: slot.crop_aspect_ratio.replace(':', ' / '),
        overflow: 'hidden',
        background: '#111',
        position: 'relative'
      }}>
        <img
          src={asset.url}
          alt={asset.original_filename}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: `${slot.crop_x}% ${slot.crop_y}%`,
            transform: `scale(${slot.crop_zoom})`,
            transformOrigin: `${slot.crop_x}% ${slot.crop_y}%`,
            display: 'block'
          }}
        />
      </div>
    )
  }

  const saveSlot = async (slot) => {
    setSaving(slot.slot_key)
    setError('')
    setSuccess('')

    const { error: saveError } = await supabase
      .from('site_media_slots')
      .upsert({
        slot_key: slot.slot_key,
        media_asset_id: slot.media_asset_id,
        project_id: slot.project_id || null,
        is_published: slot.is_published,
        crop_x: slot.crop_x,
        crop_y: slot.crop_y,
        crop_zoom: slot.crop_zoom,
        crop_aspect_ratio: slot.crop_aspect_ratio
      }, {
        onConflict: 'slot_key'
      })

    if (saveError) {
      setError(saveError.message)
    } else {
      setSuccess(
        `Fotografia ${SLOT_KEYS.indexOf(slot.slot_key) + 1} salvata correttamente.`
      )
    }

    setSaving(null)
  }

  const resetCrop = (index) => {
    setSlots(previous =>
      previous.map((slot, i) =>
        i === index
          ? { ...slot, ...DEFAULT_CROP }
          : slot
      )
    )
  }

  return (
    <main className="admin-dashboard">

      <header className="dashboard-header">
        <div>
          <p className="admin-eyebrow">MT INDUSTRY</p>
          <span className="dashboard-private">
            PRIVATE ADMINISTRATION
          </span>
        </div>
      </header>

      <section className="dashboard-welcome">
        <p className="dashboard-label">CONTENT MANAGEMENT</p>
        <h1>Selected Works<span>.</span></h1>
        <p>
          Gestisci le tre fotografie in evidenza nella homepage.
        </p>
      </section>

      {error && (
        <p style={{ color: '#ff7777' }}>
          Errore: {error}
        </p>
      )}

      {success && (
        <p style={{ color: '#9bd6a5' }}>
          {success}
        </p>
      )}

      {loading ? (
        <p>Caricamento archivio...</p>
      ) : (
        <section style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '25px'
        }}>

          {slots.map((slot, index) => (
            <article
              key={slot.slot_key}
              className="dashboard-card"
              style={{ minWidth: 0 }}
            >
              <p className="dashboard-label">
                SELECTED WORK 0{index + 1}
              </p>

              <h2>Fotografia 0{index + 1}</h2>

              {renderPreview(slot)}

              <div style={{ marginTop: '20px' }}>

                <label>FOTOGRAFIA DALL'ARCHIVIO</label>

                <select
                  value={slot.media_asset_id || ''}
                  onChange={event =>
                    updateSlot(
                      index,
                      'media_asset_id',
                      event.target.value || null
                    )
                  }
                  style={{ width: '100%', marginTop: '8px' }}
                >
                  <option value="">Nessuna fotografia</option>

                  {media.map(asset => (
                    <option key={asset.id} value={asset.id}>
                      {asset.original_filename}
                    </option>
                  ))}
                </select>

                <label style={{
                  display: 'block',
                  marginTop: '22px'
                }}>
                  PROGETTO PORTFOLIO COLLEGATO
                </label>

                <select
                  value={slot.project_id || ''}
                  onChange={event =>
                    updateSlot(
                      index,
                      'project_id',
                      event.target.value || null
                    )
                  }
                  style={{ width: '100%', marginTop: '8px' }}
                >
                  <option value="">Nessun progetto collegato</option>

                  {projects.map(project => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>

                <div style={{
                  marginTop: '25px',
                  borderTop: '1px solid #333',
                  paddingTop: '20px'
                }}>
                  <p className="dashboard-label">
                    IMPOSTAZIONI RITAGLIO
                  </p>

                  <label>Formato</label>

                  <select
                    value={slot.crop_aspect_ratio}
                    onChange={event =>
                      updateSlot(
                        index,
                        'crop_aspect_ratio',
                        event.target.value
                      )
                    }
                    style={{ width: '100%', marginTop: '8px' }}
                  >
                    {formatOptions.map(option => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <label style={{
                    display: 'block',
                    marginTop: '18px'
                  }}>
                    Posizione orizzontale: {slot.crop_x}%
                  </label>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={slot.crop_x}
                    onChange={event =>
                      updateSlot(
                        index,
                        'crop_x',
                        Number(event.target.value)
                      )
                    }
                    style={{ width: '100%' }}
                  />

                  <label style={{ display: 'block' }}>
                    Posizione verticale: {slot.crop_y}%
                  </label>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={slot.crop_y}
                    onChange={event =>
                      updateSlot(
                        index,
                        'crop_y',
                        Number(event.target.value)
                      )
                    }
                    style={{ width: '100%' }}
                  />

                  <label style={{ display: 'block' }}>
                    Zoom: {Number(slot.crop_zoom).toFixed(1)}x
                  </label>

                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.1"
                    value={slot.crop_zoom}
                    onChange={event =>
                      updateSlot(
                        index,
                        'crop_zoom',
                        Number(event.target.value)
                      )
                    }
                    style={{ width: '100%' }}
                  />

                  <button
                    type="button"
                    onClick={() => resetCrop(index)}
                    style={{ marginTop: '12px', width: '100%' }}
                  >
                    RIPRISTINA RITAGLIO
                  </button>
                </div>

                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginTop: '20px'
                }}>
                  <input
                    type="checkbox"
                    checked={slot.is_published}
                    onChange={event =>
                      updateSlot(
                        index,
                        'is_published',
                        event.target.checked
                      )
                    }
                  />
                  Slot pubblicato
                </label>

                <button
                  type="button"
                  onClick={() => saveSlot(slot)}
                  disabled={saving === slot.slot_key}
                  style={{
                    width: '100%',
                    marginTop: '20px'
                  }}
                >
                  {saving === slot.slot_key
                    ? 'SALVATAGGIO...'
                    : 'SALVA FOTOGRAFIA 0' + (index + 1)}
                </button>

              </div>
            </article>
          ))}

        </section>
      )}

      <footer className="dashboard-footer">
        MT INDUSTRY · SELECTED WORKS MANAGEMENT
      </footer>

    </main>
  )
}
