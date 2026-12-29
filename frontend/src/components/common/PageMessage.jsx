import Navbar from './Navbar'

// A whole page with one short message, and an action if it has children
const PageMessage = ({ title, text, children }) => {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <section
        role="status"
        className="mx-4 my-6 rounded-3xl bg-white px-6 py-12 text-center shadow-sm sm:mx-6 lg:mx-10"
      >
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>

        {text && <p className="mt-1 text-sm text-slate-500">{text}</p>}

        {children}
      </section>
    </div>
  )
}

export default PageMessage
