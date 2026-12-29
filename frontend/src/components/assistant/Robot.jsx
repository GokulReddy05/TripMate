// A little helper that sits on top of the chat. Only decoration, so screen
// readers skip it.
const Robot = ({ isThinking }) => {
  return (
    <svg
      viewBox="0 0 96 88"
      aria-hidden="true"
      className="h-20 w-auto overflow-visible"
    >
      {/* Neck */}
      <rect x="42" y="56" width="12" height="12" className="fill-indigo-400" />

      <g className={isThinking ? 'robot-think' : 'robot-idle'}>
        {/* Antenna */}
        <path
          d="M48 16V8"
          className="stroke-indigo-400"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle
          cx="48"
          cy="6"
          r="5"
          className={
            isThinking ? 'robot-light fill-amber-400' : 'fill-indigo-500'
          }
        />

        {/* Ears */}
        <rect x="11" y="30" width="9" height="16" rx="4.5" className="fill-indigo-400" />
        <rect x="76" y="30" width="9" height="16" rx="4.5" className="fill-indigo-400" />

        {/* Head */}
        <rect x="17" y="15" width="62" height="46" rx="19" className="fill-indigo-600" />
        <rect x="24" y="23" width="48" height="30" rx="14" className="fill-indigo-950" />

        {/* Face */}
        <g className="robot-eyes fill-cyan-300">
          <ellipse cx="38" cy={isThinking ? 34 : 36} rx="4" ry="5" />
          <ellipse cx="58" cy={isThinking ? 34 : 36} rx="4" ry="5" />
        </g>
        <circle cx="31" cy="44" r="2.5" className="fill-pink-400" />
        <circle cx="65" cy="44" r="2.5" className="fill-pink-400" />
        <path
          d={isThinking ? 'M45 46h6' : 'M43 44q5 5 10 0'}
          fill="none"
          className="stroke-cyan-300"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>

      {/* Body, which stays seated on the card */}
      <path d="M31 88v-9a14 14 0 0 1 14-14h6a14 14 0 0 1 14 14v9z" className="fill-indigo-500" />
      <path
        d="M48 82l-4.5-4.3a2.8 2.8 0 0 1 4.5-3.2 2.8 2.8 0 0 1 4.5 3.2z"
        className="fill-white"
      />

      {/* Arms */}
      <path
        d="M31 78q-9 0-10 8"
        fill="none"
        className="stroke-indigo-400"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M65 78q9-1 12-10"
        fill="none"
        className="robot-wave stroke-indigo-400"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default Robot
