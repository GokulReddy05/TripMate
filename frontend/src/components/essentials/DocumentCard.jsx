import { ExternalLink, Plus, Trash } from 'lucide-react'
import { getDocumentUrl } from '../../api/documents'
import { describeFile, getExpiryNote } from '../../utils/documentInfo'

const toneStyles = {
  good: 'text-green-700',
  warning: 'text-amber-700',
  bad: 'text-red-600',
}

// One type of document, such as Passport, with the files saved for it
const DocumentCard = ({ type, documents, trip, onAdd, onDelete }) => {
  const Icon = type.icon

  return (
    <section
      aria-label={type.label}
      className="flex min-w-0 flex-col rounded-3xl bg-white px-6 py-5 shadow-sm"
    >
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
          <Icon size={22} className="text-indigo-600" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-slate-900">{type.label}</h2>
          <p className="text-xs text-slate-500">{type.hint}</p>
        </div>

        {(type.isForEveryTrip || trip) && (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add ${type.label}`}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-500 px-3 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
          >
            <Plus size={16} />
            Add
          </button>
        )}
      </div>

      {documents.length === 0 ? (
        <p className="flex flex-1 items-center justify-center py-8 text-center text-sm text-slate-500">
          {type.isForEveryTrip || trip
            ? 'Nothing added yet.'
            : 'Plan a trip to add this.'}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {documents.map((document) => {
            const expiry = getExpiryNote(document, trip)

            return (
              <li
                key={document.id}
                className="flex items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <a
                    href={getDocumentUrl(document.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-indigo-600"
                  >
                    <span className="min-w-0 break-words">{document.name}</span>
                    <ExternalLink
                      size={14}
                      className="shrink-0 text-indigo-600"
                    />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {describeFile(document)}
                  </p>

                  {expiry && (
                    <p
                      className={`mt-1 text-xs font-medium ${toneStyles[expiry.tone]}`}
                    >
                      {expiry.text}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDelete(document)}
                  aria-label={`Delete ${document.name}`}
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                >
                  <Trash size={16} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default DocumentCard
