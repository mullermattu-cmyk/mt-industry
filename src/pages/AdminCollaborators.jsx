
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import CollaboratorMediaPicker from '../components/media/CollaboratorMediaPicker'
import CollaboratorPortfolioMedia from '../components/media/CollaboratorPortfolioMedia'

function createSlug(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function statusLabel(status) {
  if (status === 'published') return 'PUBBLICATO'
  if (status === 'archived') return 'ARCHIVIATO'
  return 'BOZZA'
}

const emptyForm = {
  name: '',
  bio: '',
  about: '',
  status: 'draft',
  sort_order: 0,
  hero_media_id: null,
  profile_image_1_id: null,
  profile_image_2_id: null
}

export default function AdminCollaborators() {
  const [collaborators, setCollaborators] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')

  const loadCollaborators = async () => {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('collaborators')
      .select('*')
      .order('sort_order', { ascending: true })

    if (error) {
      setError(error.message)
    } else {
      setCollaborators(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadCollaborators()
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const openNewForm = () => {
    setForm({
      ...emptyForm,
      sort_order: collaborators.length
    })
    setEditingId(null)
    setError('')
    setShowForm(true)
  }

  const openEditForm = (collaborator) => {
   setForm({
  name: collaborator.name || '',
  bio: collaborator.bio || '',
  about: collaborator.about || '',
  status: collaborator.status || 'draft',
  sort_order: collaborator.sort_order ?? 0,
  hero_media_id: collaborator.hero_media_id || null,
  profile_image_1_id: collaborator.profile_image_1_id || null,
  profile_image_2_id: collaborator.profile_image_2_id || null
})

    setEditingId(collaborator.id)
    setError('')
    setShowForm(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()

    if (!form.name.trim()) {
      setError('Inserisci il nome del collaboratore.')
      return
    }

    setSaving(true)
    setError('')

    const collaboratorData = {
  name: form.name.trim(),
  slug: createSlug(form.name),
  bio: form.bio.trim(),
  about: form.about.trim(),
  status: form.status,
  sort_order: Number(form.sort_order),
  hero_media_id: form.hero_media_id,
  profile_image_1_id: form.profile_image_1_id,
  profile_image_2_id: form.profile_image_2_id
}
    const { error } = editingId
      ? await supabase
          .from('collaborators')
          .update(collaboratorData)
          .eq('id', editingId)
      : await supabase
          .from('collaborators')
          .insert(collaboratorData)

    if (error) {
      setError(error.message)
      setSaving(false)
      return
    }

    setSaving(false)
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)

    await loadCollaborators()
  }

  return (
    <main className="admin-dashboard">

      <section className="dashboard-welcome">
        <p className="dashboard-label">CONTENT MANAGEMENT</p>
        <h1>Collaboratori<span>.</span></h1>
        <p>Gestisci i profili e le identità dei collaboratori di MT Industry.</p>
      </section>

      <section className="dashboard-sections">
        <article className="dashboard-card">
          <span className="dashboard-card-number">01</span>
          <h2>Collaboratori</h2>
          <p>Profili presenti nel database.</p>
          <span className="dashboard-card-status">
            {collaborators.length} PROFILI
          </span>
        </article>
      </section>

      <section className="dashboard-sections">
        <article className="dashboard-card">

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '20px',
            flexWrap: 'wrap'
          }}>
            <h2>Archivio collaboratori</h2>

            <button type="button" onClick={openNewForm}>
              + NUOVO COLLABORATORE
            </button>
          </div>

          {showForm && (
            <form onSubmit={handleSave} style={{ marginTop: '30px' }}>

              <h3>
                {editingId ? 'Modifica collaboratore' : 'Nuovo collaboratore'}
              </h3>

              <label>Nome</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Nome del collaboratore"
                required
              />

              <label>Bio breve</label>
              <textarea
                name="bio"
                value={form.bio}
                onChange={handleChange}
                placeholder="Breve presentazione..."
                rows="3"
              />

              <label>Descrizione completa</label>
              <textarea
                name="about"
                value={form.about}
                onChange={handleChange}
                placeholder="Racconta qualcosa in più sul collaboratore..."
                rows="6"
              />
              <div style={{ marginTop: '35px' }}>
  <h3>IMMAGINI DEL COLLABORATORE</h3>

  <CollaboratorMediaPicker
    label="Immagine Hero"
    selectedId={form.hero_media_id}
    onSelect={(id) =>
      setForm(previous => ({
        ...previous,
        hero_media_id: id
      }))
    }
  />

  <CollaboratorMediaPicker
    label="Immagine profilo 1"
    selectedId={form.profile_image_1_id}
    onSelect={(id) =>
      setForm(previous => ({
        ...previous,
        profile_image_1_id: id
      }))
    }
  />

  <CollaboratorMediaPicker
    label="Immagine profilo 2"
    selectedId={form.profile_image_2_id}
    onSelect={(id) =>
      setForm(previous => ({
        ...previous,
        profile_image_2_id: id
      }))
    }
  />
</div>
{editingId && (
  <CollaboratorPortfolioMedia
    collaboratorId={editingId}
  />
)}
              <label>Stato</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="draft">Bozza</option>
                <option value="published">Pubblicato</option>
                <option value="archived">Archiviato</option>
              </select>

              <label>Ordine di visualizzazione</label>
              <input
                type="number"
                name="sort_order"
                value={form.sort_order}
                onChange={handleChange}
              />

              <div style={{
                display: 'flex',
                gap: '12px',
                marginTop: '25px'
              }}>
                <button type="submit" disabled={saving}>
                  {saving ? 'SALVATAGGIO...' : 'SALVA COLLABORATORE'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                >
                  ANNULLA
                </button>
              </div>

            </form>
          )}

          {error && (
            <p style={{ color: '#ff7777', marginTop: '20px' }}>
              Errore: {error}
            </p>
          )}

          {loading && <p>Caricamento...</p>}

          {!loading && collaborators.length === 0 && (
            <p>Non ci sono ancora collaboratori nel database.</p>
          )}

          <div className="project-accordion">
            {collaborators.map(collaborator => (
              <div
                className="project-accordion-item"
                key={collaborator.id}
              >
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '15px',
                  padding: '22px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.15)'
                }}>
                  <div>
                    <strong>{collaborator.name}</strong>
                    <span style={{
                      display: 'block',
                      marginTop: '6px',
                      fontSize: '11px',
                      opacity: 0.6,
                      letterSpacing: '1px'
                    }}>
                      {statusLabel(collaborator.status)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditForm(collaborator)}
                  >
                    MODIFICA
                  </button>
                </div>
              </div>
            ))}
          </div>

        </article>
      </section>

      <footer className="dashboard-footer">
        MT INDUSTRY · COLLABORATORS MANAGEMENT
      </footer>

    </main>
  )
}
