import React from "react";
import { motion } from "framer-motion";

export default function Loader({ progress = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ 
        opacity: 0,
        scale: 1.02,
        transition: { duration: 0.8, ease: [0.43, 0.13, 0.23, 0.96] } 
      }}
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-grad-dark-noir overflow-hidden select-none"
    >
      {/* Background Ambient Radial Glows */}
      <div className="absolute w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-amber-500/10 via-transparent to-purple-500/5 blur-3xl pointer-events-none" />

      {/* Luxury Essence Spinner Container */}
      <div className="relative w-44 h-44 flex items-center justify-center mb-10">
        {/* Core Pulsing Golden Orb */}
        <motion.div
          animate={{
            scale: [1, 1.35, 1],
            boxShadow: [
              "0 0 15px rgba(198, 160, 82, 0.4)",
              "0 0 35px rgba(255, 255, 255, 0.9)",
              "0 0 15px rgba(198, 160, 82, 0.4)"
            ]
          }}
          transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
          className="absolute w-4 h-4 rounded-full bg-gradient-to-tr from-amber-300 via-white to-amber-100 z-20"
        />

        {/* Outer Unfurling Diamond Track */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 24, ease: "linear" }}
          className="absolute w-36 h-36 rounded-3xl border border-white/20 border-t-amber-400/80 border-r-white/40 shadow-[0_0_20px_rgba(198,160,82,0.15)]"
          style={{ transform: "rotate(45deg)" }}
        />

        {/* Middle Counter-Rotating Track */}
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ repeat: Infinity, duration: 18, ease: "linear" }}
          className="absolute w-28 h-28 rounded-2xl border border-white/15 border-b-amber-200/90 border-l-white/30"
          style={{ transform: "rotate(-45deg)" }}
        />

        {/* Orbiting Golden Essence Particle */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 4.5, ease: "linear" }}
          className="absolute w-36 h-36 flex items-start justify-center pointer-events-none"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_12px_#fde68a,0_0_20px_#ffffff]" />
        </motion.div>
      </div>

      {/* Brand Title with Cartier-Style Subtle Shimmer */}
      <div className="text-center z-10 px-4">
        <motion.p
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-xs uppercase tracking-[0.45em] text-amber-200/60 mb-2 font-serif"
        >
          Haute Parfumerie
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-2xl sm:text-3xl md:text-4xl font-extralight tracking-[0.35em] text-white uppercase font-display"
        >
          Atrab Aromatics
        </motion.h1>
      </div>

      {/* Minimalist Progress Meter */}
      <div className="mt-8 flex flex-col items-center gap-3 z-10 w-64 max-w-[80vw]">
        <div className="w-full h-[2px] bg-white/10 rounded-full overflow-hidden relative">
          <motion.div
            className="h-full bg-gradient-to-r from-amber-500/50 via-white to-amber-200"
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
            transition={{ ease: "easeOut", duration: 0.3 }}
          />
        </div>
        <div className="flex items-center justify-between w-full text-[11px] font-mono tracking-widest text-white/50">
          <span>EXTRACTING ESSENCE</span>
          <span>{progress}%</span>
        </div>
      </div>
    </motion.div>
  );
}
