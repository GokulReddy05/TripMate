import { Upload } from 'lucide-react'

const MAX_FILE_MB = 10

// onChange gets the file, or null and what is wrong with it
const FileField = ({ file, label = 'Choose a file', onChange }) => {
  function handleFile(e) {
    const chosen = e.target.files[0]
    if (!chosen) return

    if (chosen.size > MAX_FILE_MB * 1024 * 1024) {
      onChange(null, `Choose a file of up to ${MAX_FILE_MB} MB.`)
    } else {
      onChange(chosen, '')
    }
  }

  return (
    <label className="relative flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-6 text-center transition focus-within:border-indigo-600 hover:bg-indigo-50">
      <Upload size={24} className="text-indigo-600" />

      <span className="mt-2 max-w-full break-words text-sm font-semibold text-slate-800">
        {file ? file.name : label}
      </span>

      <span className="mt-0.5 text-xs text-slate-500">
        PDF, JPG or PNG, up to {MAX_FILE_MB} MB
      </span>

      <input
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        onChange={handleFile}
        className="sr-only"
      />
    </label>
  )
}

export default FileField
