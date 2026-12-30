import { ArrowRight } from 'lucide-react'
import { useData } from '../../context/useData'
import { getFixKey } from '../../utils/planFixes'
import { formatDayDate, formatTime } from '../../utils/tripDates'

// What moves because of the flights. skipped has the keys of the ones to leave.
const PlanFixes = ({ fixes, skipped, onSkip }) => {
  const { timeFormat } = useData().profile
  const describe = ({ date, time }) =>
    `${formatDayDate(date)}${time ? `, ${formatTime(time, timeFormat)}` : ''}`

  function handleToggle(key) {
    onSkip(
      skipped.includes(key)
        ? skipped.filter((item) => item !== key)
        : [...skipped, key]
    )
  }

  return (
    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200 px-4">
      {fixes.map((fix) => {
        const key = getFixKey(fix)

        return (
          <li key={key}>
            <label className="flex cursor-pointer items-start gap-3 py-2.5">
              <input
                type="checkbox"
                checked={!skipped.includes(key)}
                onChange={() => handleToggle(key)}
                className="mt-1 accent-indigo-600"
              />

              <span className="min-w-0">
                <span className="block break-words text-sm font-semibold text-slate-800">
                  {fix.activity.title}
                </span>

                <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                  {describe(fix.from)}
                  <ArrowRight size={12} className="text-indigo-600" />
                  <span className="sr-only">moves to</span>
                  <span className="font-medium text-indigo-600">
                    {describe(fix.to)}
                    {fix.from.time && !fix.to.time && ', no free time left'}
                  </span>
                </span>
              </span>
            </label>
          </li>
        )
      })}
    </ul>
  )
}

export default PlanFixes
