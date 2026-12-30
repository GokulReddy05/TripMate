// A labelled list to choose from. `empty` is the text of the choice for "not
// set". Everything else goes to the select itself.
const SelectField = ({ label, hint, empty, options, ...select }) => {
  return (
    <label className="block min-w-0 text-sm font-semibold text-slate-600">
      {label}
      <select
        {...select}
        className="mt-2 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-400"
      >
        <option value="">{empty}</option>
        {options.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {hint && (
        <span className="mt-1.5 block text-xs font-normal text-slate-500">
          {hint}
        </span>
      )}
    </label>
  )
}

export default SelectField
