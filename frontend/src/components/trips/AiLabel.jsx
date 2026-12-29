import { Sparkles } from 'lucide-react'

// Marks an activity that came from an AI answer
const AiLabel = () => {
  return (
    <span
      title="Suggested by AI. Check it before you go."
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600"
    >
      <Sparkles size={11} />
      AI
    </span>
  )
}

export default AiLabel
