import { Leaf } from 'lucide-react'

function SizeGauge() {
  return (
    <svg
      className="mt-10 w-full max-w-xl text-forest"
      viewBox="0 0 560 372"
      role="img"
      aria-label="Three Lakatan sizes: Grade A extra large, Grade B large, Grade C medium"
    >
      <defs>
        <symbol id="lakatan-banana" viewBox="0 0 200 60">
          <path
            d="M6 14C50 62 150 62 194 8C190 3 185 4 183 9C146 44 54 44 15 6C10 3 7 8 6 14Z"
            className="fill-forest"
          />
          <g className="fill-banana" opacity=".75">
            <circle cx="52" cy="30" r="1.6" />
            <circle cx="78" cy="38" r="1.6" />
            <circle cx="104" cy="40" r="1.6" />
            <circle cx="130" cy="37" r="1.6" />
            <circle cx="154" cy="30" r="1.6" />
            <circle cx="92" cy="34" r="1.2" />
            <circle cx="118" cy="36" r="1.2" />
          </g>
        </symbol>
      </defs>
      <g stroke="currentColor" strokeWidth="2">
        <line x1="0" y1="14" x2="560" y2="14" />
        <path d="M0 14v18M100 14v18M200 14v18M300 14v18M400 14v18M500 14v18" />
        <path
          d="M20 14v8M40 14v8M60 14v8M80 14v8M120 14v8M140 14v8M160 14v8M180 14v8M220 14v8M240 14v8M260 14v8M280 14v8M320 14v8M340 14v8M360 14v8M380 14v8M420 14v8M440 14v8M460 14v8M480 14v8M520 14v8M540 14v8"
          strokeWidth="1.5"
        />
      </g>
      <use href="#lakatan-banana" x="0" y="52" width="360" height="108" />
      <line
        x1="0"
        y1="164"
        x2="560"
        y2="164"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        opacity=".5"
      />
      <text
        x="380"
        y="116"
        className="font-stencil"
        fontSize="64"
        fontWeight="900"
        fill="currentColor"
      >
        A
      </text>
      <text x="434" y="96" fontSize="15" fontWeight="700" fill="currentColor">
        Grade A
      </text>
      <text x="434" y="116" fontSize="15" fill="currentColor">
        Extra Large
      </text>
      <use href="#lakatan-banana" x="0" y="176" width="300" height="90" />
      <line
        x1="0"
        y1="270"
        x2="560"
        y2="270"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        opacity=".5"
      />
      <text
        x="320"
        y="228"
        className="font-stencil"
        fontSize="64"
        fontWeight="900"
        fill="currentColor"
      >
        B
      </text>
      <text x="374" y="208" fontSize="15" fontWeight="700" fill="currentColor">
        Grade B
      </text>
      <text x="374" y="228" fontSize="15" fill="currentColor">
        Large
      </text>
      <use href="#lakatan-banana" x="0" y="282" width="240" height="72" />
      <line
        x1="0"
        y1="358"
        x2="560"
        y2="358"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        opacity=".5"
      />
      <text
        x="260"
        y="330"
        className="font-stencil"
        fontSize="64"
        fontWeight="900"
        fill="currentColor"
      >
        C
      </text>
      <text x="314" y="310" fontSize="15" fontWeight="700" fill="currentColor">
        Grade C
      </text>
      <text x="314" y="330" fontSize="15" fill="currentColor">
        Medium
      </text>
    </svg>
  )
}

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
