
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const PRIVATE_BUCKET = 'mt-industry-media'

async function optimizeImage(file) {
  const bitmap = await createImageBitmap(file)

  const maxDimension = 2560
  const scale = Math.min(
    1,
    maxDimension / Math.max(bitmap.width, bitmap.height)
  )

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)

  const context = canvas.getContext('2d')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const blob = await new Promise(resolve => {
    canvas.toBlob(resolve, 'image/webp', 0.85)
  })

  if (!blob) {
    throw new Error('Impossibile ottimizzare l’immagine.')
  }

  return {
    blob,
    width: canvas.width,
    height: canvas.height
  }
}

export default function CollaboratorMediaPicker({
  label,
  selectedId,
  onSelect
}) {
  const [media, setMedia] = useState([])
  const [previews, setPreviews] = useState({})
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadMedia = async () => {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('media_assets')
      .select(`
        id,
        original_filename,
        media_type,
        status,
        optimized_storage_path
      `)
      .eq('media_type', 'photo')
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setMedia(data || [])

    const urls = {}

    for (const asset of data || []) {
      if (!asset.optimized_storage_path) continue

      const { data: signedData } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .createSignedUrl(asset.optimized_storage_path, 3600)

      if (signedData?.signedUrl) {
        urls[asset.id] = signedData.signedUrl
      }
    }

    setPreviews(urls)
    setLoading(false)
  }

  useEffect(() => {
    loadMedia()
  }, [])

  const uploadImage = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Seleziona un file immagine valido.')
      return
    }

    setUploading(true)
    setError('')
    setMessage('')

    const uploadedPaths = []

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error('Utente non autenticato.')
      }

      const assetId = crypto.randomUUID()
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const folder = `${user.id}/${assetId}`

      const originalPath = `${folder}/original-${safeName}`
      const optimizedPath = `${folder}/optimized.webp`

      const optimized = await optimizeImage(file)

      const { error: originalError } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .upload(originalPath, file, {
          contentType: file.type,
          upsert: false
        })

      if (originalError) throw originalError
      uploadedPaths.push(originalPath)

      const { error: optimizedError } = await supabase.storage
        .from(PRIVATE_BUCKET)
        .upload(optimizedPath, optimized.blob, {
          contentType: 'image/webp',
          upsert: false
        })

      if (optimizedError) throw optimizedError
      uploadedPaths.push(optimizedPath)

      const { error: insertError } = await supabase
        .from('media_assets')
        .insert({
          id: assetId,
          bucket_id: PRIVATE_BUCKET,
          storage_path: originalPath,
          original_filename: file.name,
          mime_type: file.type,
          media_type: 'photo',
          size_bytes: file.size,
          width: optimized.width,
          height: optimized.height,
          status: 'draft',
          uploaded_by: user.id,
          optimized_storage_path: optimizedPath,
          optimized_mime_type: 'image/webp',
          optimized_size_bytes: optimized.blob.size
        })

      if (insertError) throw insertError

      await loadMedia()
      onSelect(assetId)

      setMessage('Immagine caricata e selezionata correttamente.')
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await supabase.storage
          .from(PRIVATE_BUCKET)
          .remove(uploadedPaths)
      }

      setError(err.message || 'Errore durante il caricamento.')
    } finally {
      setUploading(false)
    }
  }

  const selectedAsset = media.find(
    asset => asset.id === selectedId
  )

  return (
    <div style={{ marginTop: '25px' }}>
      <label>{label}</label>

      {selectedAsset && previews[selectedAsset.id] && (
        <div style={{ marginTop: '12px' }}>
          <img
            src={previews[selectedAsset.id]}
            alt={selectedAsset.original_filename}
            style={{
              width: '100%',
              maxWidth: '320px',
              aspectRatio: '16 / 9',
              objectFit: 'cover'
            }}
          />

          <p style={{ fontSize: '12px' }}>
            {selectedAsset.original_filename}
          </p>
        </div>
      )}

      {loading && <p>Caricamento archivio...</p>}

      {!loading && !error && (
        <>
          <select
            value={selectedId || ''}
            onChange={event => onSelect(event.target.value || null)}
            style={{
              display: 'block',
              width: '100%',
              marginTop: '12px'
            }}
          >
            <option value="">Nessuna immagine selezionata</option>

            {media.map(asset => (
              <option key={asset.id} value={asset.id}>
                {asset.original_filename} · {asset.status}
              </option>
            ))}
          </select>
        </>
      )}

      <div style={{ marginTop: '15px' }}>
        <label>CARICA UNA NUOVA IMMAGINE</label>

        <input
          type="file"
          accept="image/*"
          onChange={uploadImage}
          disabled={uploading}
          style={{ display: 'block', marginTop: '10px' }}
        />

        {uploading && <p>Caricamento immagine in corso...</p>}
      </div>

      {message && (
        <p style={{ color: '#8fd6a0', fontSize: '13px' }}>
          {message}
        </p>
      )}

      {error && (
        <p style={{ color: '#ff7777', fontSize: '13px' }}>
          Errore: {error}
        </p>
      )}

      {selectedId && (
        <button
          type="button"
          onClick={() => onSelect(null)}
          style={{ marginTop: '12px' }}
        >
          RIMUOVI IMMAGINE
        </button>
      )}
    </div>
  )
}
