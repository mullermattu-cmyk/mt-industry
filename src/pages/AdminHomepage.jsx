
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import HomePage from './HomePage'
import '../App.css'

const PUBLIC_BUCKET = 'mt-industry-published'

const mediaSlots = [
  { id: 'homepage_featured_video', label: 'Video principale', type: 'video' },
  { id: 'homepage_selected_photo_1', label: 'Fotografia 1', type: 'photo' },
  { id: 'homepage_selected_photo_2', label: 'Fotografia 2', type: 'photo' },
  { id: 'homepage_selected_photo_3', label: 'Fotografia 3', type: 'photo' },
  { id: 'homepage_album_cover_concerti', label: 'Copertina Concerti', type: 'photo' },
  { id: 'homepage_album_cover_automobili', label: 'Copertina Automobili', type: 'photo' },
  { id: 'homepage_album_cover_paesaggi', label: 'Copertina Paesaggi', type: 'photo' },
  { id: 'homepage_album_cover_ritratti', label: 'Copertina Ritratti', type: 'photo' },
  { id: 'homepage_album_cover_eventi', label: 'Copertina Eventi', type: 'photo' }
]

function AdminHomepage() {
  const [media, setMedia] = useState([])
  const [selectedMedia, setSelectedMedia] = useState({})
  const [initialSelection, setInitialSelection] = useState({})
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError('')

    const [mediaResult, slotsResult] = await Promise.all([
      supabase
        .from('media_assets')
        .select(`
          id,
          original_filename,
          mime_type,
          media_type,
          published_storage_path,
          status,
          created_at
        `)
        .eq('status', 'published')
        .not('published_storage_path', 'is', null)
        .order('created_at', { ascending: false }),

      supabase
        .from('site_media_slots')
        .select('slot_key, media_asset_id, is_published')
    ])

    if (mediaResult.error || slotsResult.error) {
      setError(
        mediaResult.error?.message ||
        slotsResult.error?.message ||
        'Errore durante il caricamento.'
      )
      setLoading(false)
      return
    }

    const formattedMedia = (mediaResult.data || []).map(item => ({
      ...item,
      url: supabase.storage
        .from(PUBLIC_BUCKET)
        .getPublicUrl(item.published_storage_path).data.publicUrl
    }))

    const selection = {}

    ;(slotsResult.data || []).forEach(slot => {
      if (!slot.is_published || !slot.media_asset_id) return

      const foundMedia = formattedMedia.find(
        item => item.id === slot.media_asset_id
      )

      if (foundMedia) {
        selection[slot.slot_key] = foundMedia
      }
    })

    setMedia(formattedMedia)
    setSelectedMedia(selection)
    setInitialSelection(selection)
    setLoading(false)
  }

  const currentSlot = mediaSlots.find(
    slot => slot.id === selectedSlot
  )

  const availableMedia = currentSlot
    ? media.filter(item => item.media_type === currentSlot.type)
    : []

  const mediaOverrides = Object.fromEntries(
    Object.entries(selectedMedia).map(([key, item]) => [
      key,
      item.url
    ])
  )

  const hasChanges =
    JSON.stringify(
      Object.fromEntries(
        Object.entries(selectedMedia).map(([key, item]) => [key, item.id])
      )
    ) !==
    JSON.stringify(
      Object.fromEntries(
        Object.entries(initialSelection).map(([key, item]) => [key, item.id])
      )
    )

  function handleSelectMedia(item) {
    if (!selectedSlot) return

    setSelectedMedia(previous => ({
      ...previous,
      [selectedSlot]: item
    }))

    setSuccess('')
  }

  function handleCancel() {
    setSelectedMedia(initialSelection)
    setSelectedSlot(null)
    setError('')
    setSuccess('')
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    setSuccess('')

    const rows = mediaSlots.map(slot => ({
      slot_key: slot.id,
      media_asset_id: selectedMedia[slot.id]?.id || null,
      is_published: Boolean(selectedMedia[slot.id])
    }))

    const { error } = await supabase
      .from('site_media_slots')
      .upsert(rows, { onConflict: 'slot_key' })

    if (error) {
      setError(error.message)
      setSaving(false)
      return
    }

    setInitialSelection(selectedMedia)
    setSelectedSlot(null)
    setSuccess('Homepage aggiornata correttamente.')
    setSaving(false)
  }

  return (
    <div className="admin-page homepage-editor">

      <div className="homepage-editor-header">
        <div>
          <span className="admin-eyebrow">MT INDUSTRY / CONTENT</span>
          <h1>Homepage Editor</h1>
          <p>Modifica i contenuti della Homepage direttamente dall'anteprima.</p>
        </div>

        <div className="homepage-editor-actions">
          <button
            className="homepage-cancel"
            onClick={handleCancel}
            disabled={!hasChanges && !selectedSlot}
          >
            Annulla
          </button>

          <button
            className="homepage-save"
            onClick={handleSave}
            disabled={!hasChanges || saving || loading}
          >
            {saving ? 'Salvataggio...' : 'Salva modifiche'}
          </button>
        </div>
      </div>

      {error && (
        <div className="homepage-editor-message error">
          {error}
        </div>
      )}

      {success && (
        <div className="homepage-editor-message success">
          {success}
        </div>
      )}

      <div className="homepage-editor-layout">

        <section className="homepage-preview-panel">
          <div className="homepage-panel-heading">
            <span>ANTEPRIMA HOMEPAGE</span>
            <span>LIVE PREVIEW</span>
          </div>

          <div className="homepage-live-preview">
            {loading ? (
              <p>Caricamento Homepage...</p>
            ) : (
              <HomePage
                previewMode
                mediaOverrides={mediaOverrides}
                onEditSlot={setSelectedSlot}
              />
            )}
          </div>
        </section>

        <aside className="homepage-settings-panel">
          <div className="homepage-panel-heading">
            <span>
              {selectedSlot ? 'MODIFICA CONTENUTO' : 'CONTENUTI'}
            </span>
            <span>09 ELEMENTI</span>
          </div>

          {!selectedSlot ? (
            <div className="homepage-empty-selection">
              <span>+</span>
              <p>
                Passa il cursore sopra un'immagine o il video
                nell'anteprima e clicca MODIFICA.
              </p>
            </div>
          ) : (
            <div className="homepage-selected-content">

              <span className="admin-eyebrow">
                ELEMENTO SELEZIONATO
              </span>

              <h2>{currentSlot?.label}</h2>

              {selectedMedia[selectedSlot] && (
                <div className="homepage-current-selection">
                  <span>CONTENUTO ATTUALE</span>

                  {currentSlot.type === 'photo' ? (
                    <img
                      src={selectedMedia[selectedSlot].url}
                      alt="Contenuto selezionato"
                    />
                  ) : (
                    <video
                      src={selectedMedia[selectedSlot].url}
                      muted
                      controls
                      playsInline
                    />
                  )}
                </div>
              )}

              <div className="homepage-library-heading">
                <span>ARCHIVIO MEDIA</span>
                <small>
                  {availableMedia.length} contenuti disponibili
                </small>
              </div>

              {loading ? (
                <p>Caricamento archivio...</p>
              ) : error ? (
                <p>Errore: {error}</p>
              ) : availableMedia.length === 0 ? (
                <p>
                  Non ci sono contenuti pubblicati compatibili
                  con questo elemento.
                </p>
              ) : (
                <div className="homepage-media-list">
                  {availableMedia.map(item => {
                    const isSelected =
                      selectedMedia[selectedSlot]?.id === item.id

                    return (
                      <button
                        type="button"
                        className={`homepage-media-item ${isSelected ? 'selected' : ''}`}
                        key={item.id}
                        onClick={() => handleSelectMedia(item)}
                      >
                        {item.media_type === 'photo' ? (
                          <img
                            src={item.url}
                            alt={item.original_filename}
                          />
                        ) : (
                          <video
                            src={item.url}
                            muted
                            playsInline
                            preload="metadata"
                          />
                        )}

                        <div>
                          <strong>{item.original_filename}</strong>
                          <small>
                            {isSelected ? 'SELEZIONATO' : 'SELEZIONA'}
                          </small>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}

              <button
                className="homepage-close-selection"
                onClick={() => setSelectedSlot(null)}
              >
                Chiudi selezione
              </button>
            </div>
          )}
        </aside>

      </div>
    </div>
  )
}

export default AdminHomepage
