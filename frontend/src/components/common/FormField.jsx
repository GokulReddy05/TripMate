// A labelled input. Everything else goes to the input itself.
const FormField = ({ label, ...input }) => {
  return (
    <label className="block min-w-0 text-sm font-medium text-slate-700">
      {label}
      <input
        {...input}
        className="mt-1.5 w-full min-w-0 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-indigo-400"
      />
    </label>
  )
}

export default FormField
