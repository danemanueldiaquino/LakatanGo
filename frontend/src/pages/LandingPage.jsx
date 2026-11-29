import { Leaf } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SizeGauge from '../components/SizeGauge.jsx'

const focusLink =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest'

const steps = [
  {
    number: '1',
    title: 'Choose your grade',
    description:
      'Pick Grade A, B, or C and how many crates you need. Prices are listed right on the order form.',
  },
  {
    number: '2',
    title: 'Place your order',
    description:
      'Confirm your crates and delivery details. The farm sees your order right away.',
  },
  {
    number: '3',
    title: 'Pay when it arrives',
    description:
      'Pay by cash on delivery or GCash. Check My Orders any time to see if your order is pending, packed, or delivered.',
  },
]

function StepCard({ number, title, description }) {
  return (
    <article className="relative rounded-3xl border-2 border-forest p-8 pt-12">
      <span
        aria-hidden="true"
        className="absolute -top-4 left-8 flex h-8 w-8 items-center justify-center rounded-full border-2 border-forest bg-banana"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-white" />
      </span>
      <p className="font-stencil text-6xl font-extrabold">{number}</p>
      <h3 className="mt-2 text-xl font-bold">{title}</h3>
      <p className="mt-2 text-forest/75">{description}</p>
    </article>
  )
}

function Brand({ footer = false }) {
  if (footer) {
    return <span className="font-stencil text-2xl font-extrabold">LakatanGo</span>
  }

  return (
    <Link
      to="/"
      className={`flex items-center gap-3 ${focusLink}`}
      aria-label="LakatanGo home"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-banana">
        <Leaf aria-hidden="true" className="h-5 w-5" />
      </span>
      <span className="font-stencil text-3xl font-extrabold">LakatanGo</span>
    </Link>
  )
}

export default function LandingPage() {
  useEffect(() => {
    const previousTitle = document.title
    document.title = 'LakatanGo – Fresh Lakatan, graded by size and quality'

    return () => {
      document.title = previousTitle
    }
  }, [])

  return (
    <div className="font-auth text-forest">
      <header className="bg-banana">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5"
        >
          <Brand />
          <div className="hidden items-center gap-8 text-sm font-semibold md:flex">
            <a className={`hover:underline underline-offset-4 ${focusLink}`} href="#sizes">
              Sizes
            </a>
            <a className={`hover:underline underline-offset-4 ${focusLink}`} href="#how">
              How it works
            </a>
            <a className={`hover:underline underline-offset-4 ${focusLink}`} href="#vendors">
              Vendors
            </a>
          </div>
          <div className="flex items-center gap-3 text-sm font-bold">
            <Link to="/login" className={`hidden px-3 py-2 sm:block ${focusLink}`}>
              Log in
            </Link>
            <Link
              to="/signup"
              className={`rounded-xl bg-forest px-4 py-2.5 text-banana hover:bg-[#0c2616] ${focusLink}`}
            >
              Sign up
            </Link>
          </div>
        </nav>

        <section
          id="sizes"
          className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-8 lg:grid-cols-2 lg:pb-24 lg:pt-14"
        >
          <div>
            <h1 className="font-stencil text-6xl font-extrabold leading-[0.92] sm:text-7xl lg:text-8xl">
              Fresh Lakatan, graded by size and quality.
            </h1>
            <p className="mt-6 max-w-md text-lg font-medium">
              Order crates straight from the Diaquino family farm. Pick your grade, set
              your crates, and pay by cash on delivery or GCash.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/signup"
                className={`rounded-xl bg-forest px-6 py-3.5 font-bold text-banana hover:bg-[#0c2616] ${focusLink}`}
              >
                Start ordering
              </Link>
              <a
                href="#how"
                className={`rounded-xl border-2 border-forest px-6 py-3.5 font-bold hover:bg-forest/10 ${focusLink}`}
              >
                See how it works
              </a>
            </div>
          </div>
          <SizeGauge className="w-full max-w-xl text-forest" />
        </section>
      </header>

      <section className="bg-forest text-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-8 text-center sm:grid-cols-3">
          <p>
            <span className="block font-stencil text-4xl font-extrabold text-banana">
              25 kg
            </span>
            <span className="text-sm text-white/80">in every crate</span>
          </p>
          <p>
            <span className="block font-stencil text-4xl font-extrabold text-banana">
              A, B, C
            </span>
            <span className="text-sm text-white/80">
              sorted by size and appearance
            </span>
          </p>
          <p>
            <span className="block font-stencil text-4xl font-extrabold text-banana">
              Cash or GCash
            </span>
            <span className="text-sm text-white/80">
              pay when your crates arrive
            </span>
          </p>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="max-w-lg font-stencil text-5xl font-extrabold leading-none sm:text-6xl">
          Three steps from farm to stall.
        </h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {steps.map((step) => (
            <StepCard key={step.number} {...step} />
          ))}
        </div>
      </section>

      <section id="vendors" className="bg-banana">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-20 md:grid-cols-[auto_1fr]">
          <div
            className="font-stencil text-[9rem] font-black leading-none text-forest/90 md:text-[12rem]"
            aria-hidden="true"
          >
            &ldquo;
          </div>
          <figure>
            <blockquote className="text-2xl font-semibold leading-snug sm:text-3xl">
              Reliable farm-to-stall crate ordering for local vendors and market
              retailers.
            </blockquote>
            <figcaption className="mt-6">
              <span className="block font-bold">Aling Rosa</span>
              <span className="text-forest/80">
                Fruit stall owner, Carbon Market, Cebu
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-forest p-10 text-white md:flex-row md:items-center md:p-14">
          <div>
            <h2 className="font-stencil text-5xl font-extrabold leading-none text-banana sm:text-6xl">
              Ready for your first crate?
            </h2>
            <p className="mt-3 text-white/80">
              Create a buyer account and place your first order today.
            </p>
          </div>
          <Link
            to="/signup"
            className={`shrink-0 rounded-xl bg-banana px-7 py-4 font-bold text-forest hover:bg-yellow-300 ${focusLink}`}
          >
            Create buyer account
          </Link>
        </div>
      </section>

      <footer className="border-t-2 border-dashed border-forest/20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-sm sm:flex-row sm:items-center">
          <Brand footer />
          <p className="text-forest/75">
            Diaquino Lakatan Supply, Cebu. Order by the crate. Pay by cash on delivery
            or GCash.
          </p>
          <Link
            to="/admin/login"
            className={`font-bold underline underline-offset-4 ${focusLink}`}
          >
            Admin sign in
          </Link>
        </div>
      </footer>
    </div>
  )
}
