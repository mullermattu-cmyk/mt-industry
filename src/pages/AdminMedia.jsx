
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import MediaUploader from '../components/media/MediaUploader'

const PRIVATE_BUCKET = 'mt-industry-media'
const PUBLIC_BUCKET = 'mt-industry-published'

export default function AdminMedia() {
  const [mediaItems, setMediaItems] = useState([])
  const [previewUrls, setPreviewUrls] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedType, setSelectedType] = useState('all')
const [selectedStatus, setSelectedStatus] = useState('all')
const [selectedMedia, setSelectedMedia] = useState(null)

  const loadMedia = async () => {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('media_assets')
      .select(`
        id,
        original_filename,
        media_type,
        mime_type,
        status,
        size_bytes,
                storage_path,
        optimized_storage_path,
        published_storage_path,
        optimized_size_bytes,
        bucket_id,
width,
height,
duration_seconds,
created_at,
optimized_mime_type,
published_mime_type,
published_size_bytes,
published_at
      `)
      
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }
    

    const items = data || []
    setMediaItems(items)

    const urls = {}

    for (const item of items) {
      const path = item.optimized_storage_path

      if (path) {
        const { data: signedData, error: signedError } =
          await supabase.storage
            .from(PRIVATE_BUCKET)
            .createSignedUrl(path, 3600)

        if (!signedError && signedData?.signedUrl) {
          urls[item.id] = signedData.signedUrl
        }
      }
    }

    setPreviewUrls(urls)
    setLoading(false)
  }

  useEffect(() => {
    loadMedia()
  }, [])
    const checkMediaUsage = async (mediaId) => {
    const checks = [
      {
        label: 'Immagine profilo 1 di un collaboratore',
        query: supabase.from('collaborators').select('id').eq('profile_image_1_id', mediaId)
      },
      {
        label: 'Immagine profilo 2 di un collaboratore',
        query: supabase.from('collaborators').select('id').eq('profile_image_2_id', mediaId)
      },
      {
        label: 'Immagine hero di un collaboratore',
        query: supabase.from('collaborators').select('id').eq('hero_media_id', mediaId)
      },
      {
        label: 'Immagine profilo 1 di un cliente',
        query: supabase.from('clients').select('id').eq('profile_image_1_id', mediaId)
      },
      {
        label: 'Immagine profilo 2 di un cliente',
        query: supabase.from('clients').select('id').eq('profile_image_2_id', mediaId)
      },
      {
        label: 'Immagine hero di un cliente',
        query: supabase.from('clients').select('id').eq('hero_media_id', mediaId)
      },
      {
        label: 'Copertina di un album',
        query: supabase.from('albums').select('id').eq('cover_media_id', mediaId)
      },
      {
        label: 'Contenuto associato a un progetto',
        query: supabase.from('project_media').select('id').eq('media_asset_id', mediaId)
      },
      {
        label: 'Contenuto utilizzato in una sezione del sito',
        query: supabase.from('site_media_slots').select('id').eq('media_asset_id', mediaId)
      }
    ]

    const results = await Promise.all(
      checks.map(async (check) => ({
        label: check.label,
        result: await check.query
      }))
    )

    const errors = results.filter(({ result }) => result.error)

    if (errors.length > 0) {
      throw new Error(errors[0].result.error.message)
    }

    return results
      .filter(({ result }) => result.data.length > 0)
      .map(({ label }) => label)
  }
  

const deleteMedia = async (media) => {
  try {
    // 1. Controlla che il contenuto non sia utilizzato
    const usages = await checkMediaUsage(media.id)

    if (usages.length > 0) {
      alert(
        'Impossibile eliminare questo contenuto.\n\n' +
        'È ancora utilizzato in:\n\n' +
        usages.map((usage) => '• ' + usage).join('\n')
      )
      return
    }

    // 2. Chiede conferma
    const confirmed = window.confirm(
      `Vuoi eliminare definitivamente "${media.original_filename}"?\n\n` +
      'Questa operazione non può essere annullata.'
    )

    if (!confirmed) return

    // 3. Prepara i percorsi dei file
    const paths = [
      media.storage_path,
      media.optimized_storage_path
    ].filter(Boolean)

    // 4. Elimina prima il record dal database
    const { data: deletedRecord, error: deleteError } = await supabase
      .from('media_assets')
      .delete()
      .eq('id', media.id)
      .select('id')
      .maybeSingle()

    if (deleteError) {
      throw deleteError
    }

    if (!deletedRecord) {
      throw new Error(
        'Il record non è stato eliminato. I file sono rimasti intatti.'
      )
    }

    // 5. Elimina i file da Storage
    if (paths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .remove(paths)

      if (storageError) {
        setSelectedMedia(null)
        await loadMedia()

        alert(
          'Il record è stato eliminato dal database, ma alcuni file ' +
          'potrebbero essere ancora presenti in Storage.\n\n' +
          'Errore: ' + storageError.message
        )
        return
      }
    }

    // 6. Aggiorna l'interfaccia
    setSelectedMedia(null)
    await loadMedia()

    alert('Contenuto eliminato correttamente.')

  } catch (error) {
    alert('Errore durante l’eliminazione: ' + error.message)
  }
}



  const updateMediaStatus = async (mediaId, newStatus) => {
  try {
    const media = mediaItems.find((item) => item.id === mediaId)

    if (!media) {
      throw new Error('Contenuto non trovato nell’archivio.')
    }

    let publishedPath = media.published_storage_path
    let publishedMimeType = media.published_mime_type
    let publishedSize = media.published_size_bytes
    let publishedAt = media.published_at

    // PUBBLICAZIONE
    if (newStatus === 'published') {
      const isVideo = media.media_type === 'video'

      const sourcePath = isVideo
        ? media.storage_path
        : media.optimized_storage_path || media.storage_path

      const mimeType = isVideo
        ? media.mime_type
        : media.optimized_mime_type || media.mime_type

      if (!sourcePath) {
        throw new Error('Percorso del file originale non trovato.')
      }

      // Scarica il file dal bucket privato
      const { data: file, error: downloadError } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .download(sourcePath)

      if (downloadError) throw downloadError

      // Percorso nel bucket pubblico
      publishedPath = `${media.id}/${media.original_filename}`

      // Carica il file nel bucket pubblico
      const { error: uploadError } = await supabase.storage
        .from(PUBLIC_BUCKET)
        .upload(publishedPath, file, {
          contentType: mimeType,
          cacheControl: '3600',
          upsert: true
        })

      if (uploadError) throw uploadError

      publishedMimeType = mimeType
      publishedSize = file.size
      publishedAt = new Date().toISOString()
    }

    // RIMOZIONE DELLA PUBBLICAZIONE
    if (
      newStatus === 'draft' ||
      newStatus === 'archived'
    ) {
      if (publishedPath) {
        const { error: removeError } = await supabase.storage
          .from(PUBLIC_BUCKET)
          .remove([publishedPath])

        if (removeError) throw removeError
      }

      publishedPath = null
      publishedMimeType = null
      publishedSize = null
      publishedAt = null
    }

    // Aggiorna il database
    const { error: updateError } = await supabase
      .from('media_assets')
      .update({
        status: newStatus,
        published_storage_path: publishedPath,
        published_mime_type: publishedMimeType,
        published_size_bytes: publishedSize,
        published_at: publishedAt
      })
      .eq('id', mediaId)

    if (updateError) throw updateError

    await loadMedia()

    setSelectedMedia((current) =>
      current && current.id === mediaId
        ? {
            ...current,
            status: newStatus,
            published_storage_path: publishedPath,
            published_mime_type: publishedMimeType,
            published_size_bytes: publishedSize,
            published_at: publishedAt
          }
        : current
    )

    alert(
      newStatus === 'published'
        ? 'Contenuto pubblicato correttamente.'
        : 'Stato del contenuto aggiornato correttamente.'
    )

  } catch (error) {
    alert('Errore durante l’aggiornamento: ' + error.message)
  }
}
  const filteredMedia = mediaItems.filter((item) => {
  const matchesType =
    selectedType === 'all' || item.media_type === selectedType

  const matchesStatus =
    selectedStatus === 'all' || item.status === selectedStatus

  return matchesType && matchesStatus
})

  return (
    <main style={{ padding: '40px', color: '#fff' }}>
      <p>MT INDUSTRY</p>
      <h1>Archivio multimediale</h1>
      <p>Gestisci tutte le fotografie e i video di MT Industry.</p>
      <MediaUploader
  onUploaded={() => loadMedia()}
/>

      <hr />

      <h2>Contenuti archiviati</h2>

      {loading && <p>Caricamento archivio...</p>}

      {error && <p style={{ color: '#ff7777' }}>{error}</p>}

{!loading && !error && mediaItems.length > 0 && (
  <div style={{
    display: 'flex',
    gap: '15px',
    marginTop: '20px',
    marginBottom: '20px',
    flexWrap: 'wrap'
  }}>
    <div>
      <label>TIPO DI CONTENUTO</label>
      <select
        value={selectedType}
        onChange={(event) => setSelectedType(event.target.value)}
        style={{ display: 'block', padding: '8px', marginTop: '6px' }}
      >
        <option value="all">Tutti</option>
        <option value="photo">Fotografie</option>
        <option value="video">Video</option>
      </select>
    </div>

    <div>
      <label>STATO</label>
      <select
        value={selectedStatus}
        onChange={(event) => setSelectedStatus(event.target.value)}
        style={{ display: 'block', padding: '8px', marginTop: '6px' }}
      >
        <option value="all">Tutti</option>
        <option value="draft">Bozze</option>
        <option value="published">Pubblicati</option>
        <option value="archived">Archiviati</option>
      </select>
    </div>
  </div>
)}

      {!loading && !error && mediaItems.length === 0 && (
        <p>L'archivio è ancora vuoto.</p>
      )}
{!loading && !error && mediaItems.length > 0 && filteredMedia.length === 0 && (
  <p>Nessun contenuto corrisponde ai filtri selezionati.</p>
)}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '20px',
          marginTop: '25px'
        }}
      >
{filteredMedia.map((item) => (
             <article
  key={item.id}
  onClick={() => setSelectedMedia(item)}
  style={{
    cursor: 'pointer',
    padding: '12px',
    background: '#151515',
    border: '1px solid #333'
  }}
>
            {previewUrls[item.id] ? (
              <img
                src={previewUrls[item.id]}
                alt={item.original_filename}
                style={{
                  width: '100%',
                  aspectRatio: '16 / 9',
                  objectFit: 'cover'
                }}
              />
            ) : (
                
              <div
                style={{
                  aspectRatio: '16 / 9',
                  background: '#202020',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {item.media_type === 'video' ? 'VIDEO' : 'ANTEPRIMA NON DISPONIBILE'}
              </div>
            )}

            <div style={{ marginTop: '10px' }}>
  <p style={{ fontSize: '14px', margin: '5px 0' }}>
    <strong>{item.original_filename}</strong>
  </p>

  <p style={{ fontSize: '12px', color: '#aaa', margin: '5px 0' }}>
    Tipo: {item.media_type === 'photo' ? 'Fotografia' : 'Video'}
  </p>

  <p style={{ fontSize: '12px', color: '#aaa', margin: '5px 0' }}>
    Formato: {item.mime_type || 'Non disponibile'}
  </p>

  {item.width && item.height && (
    <p style={{ fontSize: '12px', color: '#aaa', margin: '5px 0' }}>
      Risoluzione: {item.width} × {item.height} px
    </p>
  )}

  <p style={{ fontSize: '12px', color: '#aaa', margin: '5px 0' }}>
    Peso originale: {(item.size_bytes / 1024 / 1024).toFixed(2)} MB
  </p>

  {item.optimized_size_bytes && (
    <p style={{ fontSize: '12px', color: '#aaa', margin: '5px 0' }}>
      Peso ottimizzato: {(item.optimized_size_bytes / 1024 / 1024).toFixed(2)} MB
    </p>
  )}

  <p style={{ fontSize: '12px', color: '#aaa', margin: '5px 0' }}>
    Caricato il: {new Date(item.created_at).toLocaleDateString('it-CH')}
  </p>

  <small>{item.status.toUpperCase()}</small>
</div>
          </article>
        ))}
      </div>
            {selectedMedia && (
        <div
          onClick={() => setSelectedMedia(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '30px'
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              background: '#151515',
              border: '1px solid #333',
              padding: '30px',
              width: '100%',
              maxWidth: '800px',
              maxHeight: '90vh',
              overflowY: 'auto',
              color: '#fff'
            }}
          >
            <button
              onClick={() => setSelectedMedia(null)}
              style={{
                float: 'right',
                background: 'transparent',
                color: '#fff',
                border: '1px solid #555',
                padding: '8px 12px',
                cursor: 'pointer'
              }}
            >
              Chiudi ✕
            </button>

            <h2>Dettaglio contenuto</h2>

            {previewUrls[selectedMedia.id] && (
              <img
                src={previewUrls[selectedMedia.id]}
                alt={selectedMedia.original_filename}
                style={{
                  width: '100%',
                  maxHeight: '400px',
                  objectFit: 'contain',
                  marginTop: '20px'
                }}
              />
            )}

            <h3>{selectedMedia.original_filename}</h3>

            <p>Tipo: {selectedMedia.media_type === 'photo' ? 'Fotografia' : 'Video'}</p>
            <p>Formato: {selectedMedia.mime_type || 'Non disponibile'}</p>

            {selectedMedia.width && selectedMedia.height && (
              <p>
                Risoluzione: {selectedMedia.width} × {selectedMedia.height} px
              </p>
            )}

            {selectedMedia.duration_seconds && (
              <p>Durata: {selectedMedia.duration_seconds} secondi</p>
            )}

            <p>
              Peso originale: {(selectedMedia.size_bytes / 1024 / 1024).toFixed(2)} MB
            </p>

            {selectedMedia.optimized_size_bytes && (
              <p>
                Peso ottimizzato: {(selectedMedia.optimized_size_bytes / 1024 / 1024).toFixed(2)} MB
              </p>
            )}

            <p>
              Caricato il: {new Date(selectedMedia.created_at).toLocaleDateString('it-CH')}
            </p>

            <div style={{ marginTop: '20px' }}>
  <label style={{ display: 'block', marginBottom: '8px' }}>
    STATO DEL CONTENUTO
  </label>

  <select
    value={selectedMedia.status}
    onChange={(event) =>
      updateMediaStatus(selectedMedia.id, event.target.value)
    }
    style={{
      padding: '10px',
      background: '#222',
      color: '#fff',
      border: '1px solid #555',
      width: '100%'
    }}
  >
    <option value="draft">Bozza</option>
    <option value="published">Pubblicato</option>
    <option value="archived">Archiviato</option>
  </select>
</div>
<div style={{ marginTop: '30px' }}>
  <button
    type="button"
    onClick={() => deleteMedia(selectedMedia)}
    style={{
      padding: '12px 20px',
      background: '#8b2525',
      color: '#fff',
      border: '1px solid #b33',
      cursor: 'pointer',
      width: '100%'
    }}
  >
    ELIMINA CONTENUTO
  </button>
</div>
          </div>
        </div>
      )}
    </main>
  )
}
