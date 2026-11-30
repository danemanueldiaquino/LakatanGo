import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useLocation, useOutlet } from 'react-router-dom'

export default function PageTransition({
  children,
  outletContext,
  transitionKey,
  className = '',
}) {
  const location = useLocation()
  const outlet = useOutlet(outletContext)
  const shouldReduceMotion = useReducedMotion()
  const pageKey = transitionKey || location.pathname
  const offset = shouldReduceMotion ? 0 : 10
  const duration = shouldReduceMotion ? 0 : 0.24

  return (
    <div className={`grid min-w-0 ${className}`}>
      <AnimatePresence mode="sync">
        <motion.div
          key={pageKey}
          initial={{ opacity: 0, y: offset }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -offset }}
          transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 [grid-area:1/1]"
        >
          {children ?? outlet}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
