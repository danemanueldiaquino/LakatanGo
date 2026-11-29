import { Leaf } from 'lucide-react'
import SizeGauge from '../SizeGauge.jsx'

export default function AuthLayout({
  stamp,
  title,
  description,
  footer,
  children,
}) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-white font-auth text-forest lg:grid-cols-[1.15fr_1fr]">
      <aside className="flex flex-col justify-between bg-banana p-8 sm:p-14">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-banana">
            <Leaf aria-hidden="true" className="h-6 w-6" />
          </div>
          <span className="font-stencil text-3xl font-extrabold">LakatanGo</span>
        </div>

        <div className="my-10 lg:my-0">
          <h1 className="max-w-xl font-stencil text-5xl font-extrabold leading-[0.95] sm:text-7xl">
            Fresh Lakatan, graded by size and quality.
          </h1>
          <SizeGauge />
        </div>

        <p className="text-sm font-medium">
          Order by the crate. Pay by cash on delivery or GCash.
        </p>
      </aside>

      <main className="flex items-center justify-center bg-white p-6 pt-12 sm:p-10">
        <section className="relative my-2 w-full max-w-md rounded-3xl border-2 border-forest p-6 pt-10 sm:p-10 sm:pt-12">
          <span
            aria-hidden="true"
            className="absolute -top-4 left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border-2 border-forest bg-banana"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-white" />
          </span>
          <span className="inline-block -rotate-3 rounded border-2 border-forest px-3 py-0.5 font-stencil text-lg font-extrabold">
            {stamp}
          </span>
          <h2 className="mt-4 text-4xl font-bold tracking-tight">{title}</h2>
          <p className="mt-2 text-forest/70">{description}</p>
          {children}
          <div className="my-6 border-t-2 border-dashed border-forest/20" />
          <div className="text-center text-sm text-forest/70">{footer}</div>
        </section>
      </main>
    </div>
  )
}
