import { useEffect, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { fetchDocuments, removeDocument } from '../../api/documents'
import { documentTypes } from '../../data/documentTypes'
import ConfirmDialog from '../common/ConfirmDialog'
import DocumentCard from './DocumentCard'
import UploadDialog from './UploadDialog'

// The documents of one trip. Use the trip's id as the key.
const TripEssentials = ({ trip }) => {
  const deleteDialogRef = useRef(null)
  const [documents, setDocuments] = useState(null)
  const [error, setError] = useState('')
  // The type being added, and the document being deleted
  const [newType, setNewType] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    fetchDocuments(trip.id)
      .then(setDocuments)
      .catch((error) => setError(error.message))
  }, [trip.id])

  function handleAskDelete(document) {
    setToDelete(document)
    setDeleteError('')
    deleteDialogRef.current.showModal()
  }

  async function handleDelete() {
    setIsDeleting(true)
    setDeleteError('')

    try {
      await removeDocument(trip.id, toDelete.id)
      setDocuments((current) =>
        current.filter((item) => item.id !== toDelete.id)
      )
      deleteDialogRef.current?.close()
    } catch (error) {
      setDeleteError(`Not deleted. ${error.message}`)
    }

    setIsDeleting(false)
  }

  return (
    <>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          {error}
        </p>
      )}

      {!documents && !error && (
        <p className="py-10 text-center text-sm text-slate-500">
          Loading your documents...
        </p>
      )}

      {documents && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:flex-1 xl:grid-cols-3">
          {documentTypes.map((type) => (
            <DocumentCard
              key={type.value}
              type={type}
              trip={trip}
              documents={documents.filter((item) => item.type === type.value)}
              onAdd={() => setNewType(type)}
              onDelete={handleAskDelete}
            />
          ))}
        </div>
      )}

      <p className="mt-4 flex items-start justify-center gap-2 text-xs text-slate-500">
        <Lock size={14} className="mt-px shrink-0 text-indigo-600" />
        Only for this trip, in private storage that only opens for your
        account. Never sent to the AI.
      </p>

      {newType && (
        <UploadDialog
          type={newType}
          trip={trip}
          onAdded={(document) =>
            setDocuments((current) => [...current, document])
          }
          onClose={() => setNewType(null)}
        />
      )}

      <ConfirmDialog
        ref={deleteDialogRef}
        title="Delete this document?"
        cancelLabel="Keep It"
        error={deleteError}
        isBusy={isDeleting}
        onConfirm={handleDelete}
      >
        "{toDelete?.name}" and its file will be removed. This can't be undone.
      </ConfirmDialog>
    </>
  )
}

export default TripEssentials
