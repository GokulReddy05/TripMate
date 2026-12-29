import { Image, Sparkles } from 'lucide-react'
import { useState } from 'react'

const CoverSelector = ({ cover, setCover }) => {
  const [isGenerating, setIsGenerating] = useState(false)

  const handleGenerateCover = () => {
    setIsGenerating(true)

    setTimeout(() => {
      setCover(
        'https://images.unsplash.com/photo-1665125999123-8424c383f80d?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTF8fHN3aXR6ZXJsYW5kJTIwZ3JpbmRlbHdhbGR8ZW58MHx8MHx8fDA%3D'
      )

      setIsGenerating(false)
    }, 1500)
  }

  return (
    <section className="mt-2 w-full rounded-3xl bg-white px-6 py-5 shadow-sm">
      {/* Title */}
      <div className="flex items-center gap-3">
        <Image
          size={20}
          className="text-indigo-600"
        />

        <h1 className="text-xl font-bold text-slate-900">
          Choose a Cover for your Journey
        </h1>
      </div>

      {/* AI Cover Area */}
      <div className="mt-5 flex flex-col items-start gap-4 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        {cover ? (
          <img
            src={cover}
            alt="Trip cover"
            className="h-32 w-52 rounded-xl object-cover"
          />
        ) : (
          <div>
            {/* Description */}
            <div>
              <div className="flex items-center gap-2">
                <Sparkles
                  size={18}
                  className="text-indigo-600"
                />

                <h2 className="text-sm font-semibold text-slate-800">
                  Create with AI
                </h2>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Let AI create a unique cover inspired by your journey.
              </p>
            </div>
          </div>
        )}

        {/* Generate Button */}
        <button
          type="button"
          onClick={handleGenerateCover}
          disabled={isGenerating}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Sparkles size={17} />

          {isGenerating
            ? 'Creating...'
            : cover
              ? 'Regenerate Cover'
              : 'Generate AI Cover'}
        </button>
      </div>
    </section>
  )
}

export default CoverSelector