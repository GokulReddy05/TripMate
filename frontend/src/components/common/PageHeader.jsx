const PageHeader = ({ title, accent, description }) => {
  return (
    <header>
      <h1 className="flex flex-wrap items-center gap-x-3 text-5xl font-bold text-slate-900">
        {title}
        <span className="caveat text-indigo-500">{accent}</span>
      </h1>

      <p className="mt-3 text-sm text-slate-600">{description}</p>
    </header>
  )
}

export default PageHeader
