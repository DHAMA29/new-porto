import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/* ==========================================================================
   TOAST — notifikasi kecil (email tersalin dll)
   ========================================================================== */

export default function Toast({ msg }) {
  return (
    <AnimatePresence>
      {msg && (
        <motion.div
          className="toast"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ type: 'spring', mass: 0.7, stiffness: 260, damping: 22 }}
        >
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
