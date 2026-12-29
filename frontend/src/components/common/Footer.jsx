import {
  Camera,
  Globe,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react'

const Footer = () => {
  return (
    <footer className="mt-8 border-t border-slate-200 bg-white">
      <div className="mx-4 py-8 sm:mx-6 lg:mx-10">

        <div className="grid grid-cols-2 gap-8 lg:grid-cols-5 lg:gap-0">

          {/* Brand */}
          <div className="col-span-2 lg:col-span-1 lg:pr-8">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <span className="text-2xl">🧳</span>
              </div>

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Trip<span className="text-indigo-600">Mate</span>
                </h2>

                <p className="text-xs text-slate-500">
                  Plan, Organize, Remember.
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-xs text-sm leading-6 text-slate-600">
              Your AI travel companion for smarter journeys and timeless
              memories.
            </p>

            {/* Social Icons */}
            <div className="mt-5 flex items-center gap-3">
              <button className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-50">
                <Camera size={17} />
              </button>

              <button className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-50">
                <MessageCircle size={17} />
              </button>

              <button className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-50">
                <Globe size={17} />
              </button>

              <button className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-50">
                <Mail size={17} />
              </button>
            </div>
          </div>

          {/* Product */}
          <div className="border-slate-200 lg:border-l lg:px-8">
            <h3 className="text-sm font-semibold text-slate-900">
              Product
            </h3>

            <div className="mt-4 flex flex-col gap-2.5 text-sm text-slate-600">
              <p className="cursor-pointer hover:text-indigo-600">
                Features
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                Trips
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                Itinerary
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                AI Assistant
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                Maps
              </p>
            </div>
          </div>

          {/* Support */}
          <div className="border-slate-200 lg:border-l lg:px-8">
            <h3 className="text-sm font-semibold text-slate-900">
              Support
            </h3>

            <div className="mt-4 flex flex-col gap-2.5 text-sm text-slate-600">
              <p className="cursor-pointer hover:text-indigo-600">
                Help Center
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                Contact Us
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                Privacy Policy
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                Terms & Conditions
              </p>
            </div>
          </div>

          {/* Company */}
          <div className="border-slate-200 lg:border-l lg:px-8">
            <h3 className="text-sm font-semibold text-slate-900">
              Company
            </h3>

            <div className="mt-4 flex flex-col gap-2.5 text-sm text-slate-600">
              <p className="cursor-pointer hover:text-indigo-600">
                About Us
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                Blog
              </p>

              <p className="cursor-pointer hover:text-indigo-600">
                Careers
              </p>
            </div>
          </div>

          {/* Newsletter */}
          <div className="col-span-2 border-slate-200 lg:col-span-1 lg:border-l lg:pl-8">
            <h3 className="text-lg font-semibold text-indigo-600">
              Stay In The Loop
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Get travel tips, updates and inspiration straight to your
              inbox.
            </p>

            <div className="mt-4 flex items-center gap-3">
              <input
                type="email"
                placeholder="Enter your email"
                className="h-14 min-w-0 flex-1 rounded-xl border border-slate-200 px-4 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
              />

              <button className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700">
                <Send size={20} />
              </button>
            </div>
          </div>

        </div>

        {/* Bottom */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500">
          <p>
            © 2026 TripMate. All rights reserved.
          </p>

          <div className="flex gap-6">
            <p className="cursor-pointer hover:text-slate-800">
              Privacy
            </p>

            <p className="cursor-pointer hover:text-slate-800">
              Terms
            </p>
          </div>
        </div>

      </div>
    </footer>
  )
}

export default Footer