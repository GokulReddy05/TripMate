import {
  ChevronDown,
  MapPin,
  MoreVertical,
  Plus,
  SquarePen,
  Trash,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useData } from '../../context/useData'
import { activityCategories } from '../../data/activityCategories'
import { addDays, formatDayDate, formatTime } from '../../utils/tripDates'
import AiLabel from './AiLabel'

const ItineraryContent = ({
  tripDays,
  days,
  setDays,
}) => {
  const { timeFormat } = useData().profile

  const [showActivityEditor, setShowActivityEditor] =
    useState(false)

  const [showCategoryDropdown, setShowCategoryDropdown] =
    useState(false)

  const [activity, setActivity] = useState({
    id: null,
    category: 'Activity',
    title: '',
    time: '',
    notes: '',
  })

  const [activeDayId, setActiveDayId] = useState(null)

  const selectedCategory = activityCategories.find(
    (category) =>
      category.name === activity.category
  )

  const SelectedIcon = selectedCategory.icon

  function handleCategorySelect(category) {
    setActivity({
      ...activity,
      category: category.name,
    })

    setShowCategoryDropdown(false)
  }

  // Add another day
  function handleAddDay() {
    setDays((prevDays) => {

      // Don't create more days than selected date range
      if (prevDays.length >= tripDays) {
        return prevDays
      }

      const lastDay =
        prevDays[prevDays.length - 1]

      const nextDay = {
        id: crypto.randomUUID(),
        day: lastDay.day + 1,
        date: addDays(lastDay.date, 1),
        activities: [],
      }

      return [
        ...prevDays,
        nextDay,
      ]
    })
  }

  // Add activity
  function handleAddActivity(dayId) {
    setActivity({
      id: null,
      category: 'Activity',
      title: '',
      time: '',
      notes: '',
    })

    setActiveDayId(dayId)
    setShowCategoryDropdown(false)
    setShowActivityEditor(true)
  }

  // Save activity
  function handleSaveActivity() {
    if (!activity.title.trim()) {
      return
    }

    if (activity.id === null) {

      const newActivity = {
        ...activity,
        id: crypto.randomUUID(),
      }

      setDays((prevDays) =>
        prevDays.map((day) =>
          day.id === activeDayId
            ? {
                ...day,
                activities: [
                  ...day.activities,
                  newActivity,
                ],
              }
            : day
        )
      )

    } else {

      setDays((prevDays) =>
        prevDays.map((day) =>
          day.id === activeDayId
            ? {
                ...day,
                activities:
                  day.activities.map(
                    (tripActivity) =>
                      tripActivity.id ===
                      activity.id
                        ? activity
                        : tripActivity
                  ),
              }
            : day
        )
      )
    }

    setActivity({
      id: null,
      category: 'Activity',
      title: '',
      time: '',
      notes: '',
    })

    setActiveDayId(null)
    setShowCategoryDropdown(false)
    setShowActivityEditor(false)
  }

  // Cancel activity
  function handleCancelActivity() {
    setShowActivityEditor(false)
    setShowCategoryDropdown(false)
    setActiveDayId(null)

    setActivity({
      id: null,
      category: 'Activity',
      title: '',
      time: '',
      notes: '',
    })
  }

  // Delete activity
  function handleDeleteActivity(
    dayId,
    activityId
  ) {
    setDays((prevDays) =>
      prevDays.map((day) =>
        day.id === dayId
          ? {
              ...day,
              activities:
                day.activities.filter(
                  (tripActivity) =>
                    tripActivity.id !==
                    activityId
                ),
            }
          : day
      )
    )
  }

  // Edit activity
  function handleEditActivity(
    dayId,
    activityId
  ) {
    const selectedDay = days.find(
      (day) => day.id === dayId
    )

    const activityToEdit =
      selectedDay?.activities.find(
        (tripActivity) =>
          tripActivity.id === activityId
      )

    if (!activityToEdit) {
      return
    }

    setActivity(activityToEdit)
    setActiveDayId(dayId)
    setShowCategoryDropdown(false)
    setShowActivityEditor(true)
  }

  return (
    <div className="w-full">

      {/* Header */}
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900">
          Your Itinerary
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Build your trip day by day
        </p>
      </div>

      {/* Days */}
      {days.map((day) => (

        <div
          key={day.id}
          className="mt-5 overflow-hidden rounded-2xl border border-slate-200 first:mt-0"
        >

          {/* Day Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">

            <div className="flex items-center gap-3">

              <p className="shrink-0 whitespace-nowrap rounded-xl bg-blue-50 px-3 py-1.5 text-sm font-bold text-indigo-600">
                Day {day.day}
              </p>

              <p className="text-sm text-slate-500">
                {formatDayDate(day.date)}
              </p>

            </div>

            <div className="flex items-center gap-3">

              <p className="hidden text-xs font-medium text-slate-600 sm:block">
                {day.activities.length} Activities
              </p>

              <button
                type="button"
                className="rounded-lg p-1 transition hover:bg-slate-100"
              >
                <SquarePen
                  size={17}
                  className="text-slate-600"
                />
              </button>

              <div className="rounded-lg p-1">
                <MoreVertical
                  size={18}
                  className="text-slate-600"
                />
              </div>

            </div>

          </div>

          {/* Activities */}
          <div className="px-5 py-2">

            {day.activities.length === 0 && (
              <div className="py-5 text-center">
                <p className="text-xs text-slate-400">
                  No activities yet
                </p>
              </div>
            )}

            {day.activities.map(
              (tripActivity, index) => {

                const ActivityIcon =
                  activityCategories.find(
                    (category) =>
                      category.name ===
                      tripActivity.category
                  )?.icon || MapPin

                return (
                  <div
                    key={tripActivity.id}
                    className="flex items-stretch"
                  >

                    {/* Timeline */}
                    <div className="flex w-24 shrink-0">

                      <div className="relative flex w-5 justify-center">

                        {/* Vertical timeline */}
                        {index <
                          day.activities.length -
                            1 && (
                          <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-indigo-200" />
                        )}

                        {/* Dot */}
                        <div className="relative z-10 mt-4 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-600" />

                      </div>

                      {/* Time */}
                      <div className="pt-3">
                        <p className="whitespace-nowrap text-xs font-medium text-slate-600">
                          {formatTime(
                            tripActivity.time,
                            timeFormat
                          )}
                        </p>
                      </div>

                    </div>

                    {/* Activity */}
                    <div className="flex min-w-0 flex-1 items-center border-b border-slate-100 py-2.5">

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
                        <ActivityIcon
                          size={17}
                          className="text-indigo-600"
                        />
                      </div>

                      <div className="ml-3 min-w-0 flex-1">

                        <p className="truncate text-xs font-semibold text-slate-800">
                          {tripActivity.title}
                        </p>

                        <div className="flex items-center gap-3">

                          <p className="text-xs text-slate-500">
                            {tripActivity.category}
                          </p>

                          {tripActivity.notes && (
                            <p className="truncate text-xs text-slate-400">
                              {tripActivity.notes}
                            </p>
                          )}

                        </div>

                      </div>

                      {tripActivity.aiItineraryId && <AiLabel />}

                      {/* Actions */}
                      <div className="ml-3 flex items-center gap-2">

                        <button
                          type="button"
                          onClick={() =>
                            handleEditActivity(
                              day.id,
                              tripActivity.id
                            )
                          }
                          className="rounded-lg p-1.5 transition hover:bg-slate-100"
                        >
                          <SquarePen
                            size={16}
                            className="text-slate-600"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteActivity(
                              day.id,
                              tripActivity.id
                            )
                          }
                          className="rounded-lg p-1.5 transition hover:bg-red-50"
                        >
                          <Trash
                            size={16}
                            className="text-slate-500"
                          />
                        </button>

                      </div>

                    </div>

                  </div>
                )
              }
            )}

            {/* Activity Editor */}
            {showActivityEditor &&
              activeDayId === day.id && (
                <div className="border-b border-slate-200 py-3">

                  <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">

                    {/* Category */}
                    <div className="relative shrink-0">

                      <button
                        type="button"
                        onClick={() =>
                          setShowCategoryDropdown(
                            !showCategoryDropdown
                          )
                        }
                        className="flex h-10 w-32 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
                      >

                        <div className="flex min-w-0 items-center gap-2">

                          <SelectedIcon
                            size={16}
                            className="shrink-0 text-indigo-600"
                          />

                          <span className="truncate">
                            {activity.category}
                          </span>

                        </div>

                        <ChevronDown
                          size={15}
                          className={`text-slate-400 transition-transform ${
                            showCategoryDropdown
                              ? 'rotate-180'
                              : ''
                          }`}
                        />

                      </button>

                      {showCategoryDropdown && (
                        <div className="absolute left-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg">

                          {activityCategories.map(
                            (category) => {

                              const CategoryIcon =
                                category.icon

                              return (
                                <button
                                  key={category.name}
                                  type="button"
                                  onClick={() =>
                                    handleCategorySelect(
                                      category
                                    )
                                  }
                                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-indigo-50"
                                >

                                  <CategoryIcon
                                    size={16}
                                  />

                                  <span>
                                    {category.name}
                                  </span>

                                </button>
                              )
                            }
                          )}

                        </div>
                      )}

                    </div>

                    {/* Activity Name */}
                    <input
                      type="text"
                      placeholder="Activity name"
                      maxLength={120}
                      value={activity.title}
                      onChange={(e) =>
                        setActivity({
                          ...activity,
                          title: e.target.value,
                        })
                      }
                      className="h-10 min-w-40 flex-1 rounded-lg lg:min-w-0 border border-slate-200 px-3 text-sm outline-none focus:border-indigo-400"
                    />

                    {/* Time */}
                    <input
                      type="time"
                      value={activity.time}
                      onChange={(e) =>
                        setActivity({
                          ...activity,
                          time: e.target.value,
                        })
                      }
                      className="h-10 w-32 shrink-0 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-400"
                    />

                    {/* Cancel */}
                    <button
                      type="button"
                      onClick={handleCancelActivity}
                      className="rounded-lg p-2 hover:bg-slate-100"
                    >
                      <X
                        size={18}
                        className="text-slate-500"
                      />
                    </button>

                  </div>

                  {/* Notes */}
                  <input
                    type="text"
                    placeholder="Add notes (optional)"
                    maxLength={1000}
                    value={activity.notes}
                    onChange={(e) =>
                      setActivity({
                        ...activity,
                        notes: e.target.value,
                      })
                    }
                    className="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-400"
                  />

                  {/* Save */}
                  <div className="mt-2 flex justify-end">

                    <button
                      type="button"
                      onClick={handleSaveActivity}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      Save Activity
                    </button>

                  </div>

                </div>
              )}

            {/* Add Activity */}
            <button
              type="button"
              onClick={() =>
                handleAddActivity(day.id)
              }
              className="flex w-full items-center justify-center gap-1 py-2.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
            >
              <Plus size={15} />
              Add Activity
            </button>

          </div>

        </div>
      ))}

      {/* Add Another Day */}
      {days.length < tripDays && (
        <button
          type="button"
          onClick={handleAddDay}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 py-2.5 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50"
        >
          <Plus size={17} />
          Add Another Day
        </button>
      )}

    </div>
  )
}

export default ItineraryContent