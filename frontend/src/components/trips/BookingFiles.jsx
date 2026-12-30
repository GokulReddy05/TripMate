import { useState } from 'react'
import { ExternalLink, Upload } from 'lucide-react'
import { getDocumentUrl } from '../../api/documents'
import { documentTypes } from '../../data/documentTypes'
import { getDocumentName, getDocumentType } from '../../utils/bookings'
import UploadDialog from '../essentials/UploadDialog'

// The ticket or hotel booking of an activity, or a button to upload it
const BookingFiles = ({ activity, trip, documents, onUploaded }) => {
  const [isOpen, setIsOpen] = useState(false)
  const type = getDocumentType(activity)

  if (!type) return null

  const name = getDocumentName(activity)
  const word = type === 'ticket' ? 'Ticket' : 'Booking'
  const files = documents.filter(
    (item) => item.type === type && item.name === name
  )

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {files.map((file, index) => (
        <a
          key={file.id}
          href={getDocumentUrl(file)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
        >
          <ExternalLink size={13} />
          Open {word}
          {files.length > 1 && ` ${index + 1}`}
          <span className="sr-only">
            for {name} (opens in a new tab)
          </span>
        </a>
      ))}

      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Upload ${word.toLowerCase()} for ${name}`}
        className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600"
      >
        <Upload size={13} />
        {files.length > 0 ? 'Add Another' : `Upload ${word}`}
      </button>

      {isOpen && (
        <UploadDialog
          type={documentTypes.find(({ value }) => value === type)}
          trip={trip}
          fixedName={name}
          onAdded={onUploaded}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}

export default BookingFiles
