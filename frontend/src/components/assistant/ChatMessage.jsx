import { Sparkles } from 'lucide-react'

const ChatMessage = ({ role, children }) => {
  if (role === 'user') {
    return (
      <div className="ml-auto w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-br-md bg-indigo-600 px-4 py-3 text-sm text-white sm:max-w-[70%]">
        <span className="sr-only">You: </span>
        {children}
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
        <Sparkles size={17} className="text-indigo-600" />
      </div>

      <div className="min-w-0 max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-tl-md bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-700 sm:max-w-[70%]">
        <span className="sr-only">Assistant: </span>
        {children}
      </div>
    </div>
  )
}

export default ChatMessage
