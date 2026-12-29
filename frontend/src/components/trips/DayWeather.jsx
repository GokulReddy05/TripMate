import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Sun,
} from 'lucide-react'

const conditions = {
  sunny: { label: 'Sunny', icon: Sun },
  cloudy: { label: 'Cloudy', icon: Cloud },
  fog: { label: 'Foggy', icon: CloudFog },
  rain: { label: 'Rain', icon: CloudRain },
  snow: { label: 'Snow', icon: CloudSnow },
  storm: { label: 'Storms', icon: CloudLightning },
}

// Usual weather is not a forecast, so it must never look like one
const kinds = {
  forecast: 'Forecast',
  usual: 'Usual for this date',
  past: 'On this day',
}

const DayWeather = ({ weather }) => {
  const { label, icon: WeatherIcon } = conditions[weather.condition]

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-indigo-50 px-4 py-2.5">
      <WeatherIcon size={26} className="shrink-0 text-indigo-600" />

      <div>
        <p className="text-sm font-bold text-slate-900">
          {weather.high}°C
          <span className="ml-1.5 font-medium text-slate-500">
            <span className="sr-only">low </span>
            {weather.low}°C
          </span>
        </p>

        <p className="text-xs text-slate-600">
          {label}
          {weather.rainChance !== null && ` • ${weather.rainChance}% rain or snow`}
        </p>

        <p className="text-xs text-slate-500">
          {kinds[weather.kind]} •{' '}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-indigo-600"
          >
            Open-Meteo
          </a>
        </p>
      </div>
    </div>
  )
}

export default DayWeather
