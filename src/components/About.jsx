import React from "react";
import { motion } from "framer-motion";
import { Sparkles, HeartHandshake, Crown, Shield, Droplets } from "lucide-react";

export default function About() {
  const features = [
    {
      icon: Sparkles,
      title: "Exceptional Quality",
      description:
        "Meticulously sourced from the world's most prestigious perfume houses and master perfumers, ensuring unparalleled excellence in every flacon.",
      highlight: "Pure Botanicals"
    },
    {
      icon: HeartHandshake,
      title: "Passionate Craftsmanship",
      description:
        "Each fragrance is a testament to artisanal dedication, blending ancestral Eastern maceration with French refinement to resonate with the soul.",
      highlight: "Master Distillation"
    },
    {
      icon: Crown,
      title: "Timeless Luxury",
      description:
        "From weighted crystal flacons to the lingering sillage that marks your passage, we deliver an immersive experience transcending the ordinary.",
      highlight: "Legacy Presentation"
    }
  ];

  return (
    <section id="about" className="relative py-16 sm:py-28 lg:py-36 px-4 sm:px-6 lg:px-8 overflow-hidden">
      
      {/* Background Geometric Grid Accent */}
      <div className="absolute inset-0 bg-perfume-pattern opacity-40 pointer-events-none" />
      
      {/* Ambient Lighting Orbs */}
      <div className="absolute top-1/3 -right-32 w-96 h-96 rounded-full bg-[radial-gradient(circle,_rgba(245,158,11,0.08)_0%,_transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-10 -left-32 w-96 h-96 rounded-full bg-[radial-gradient(circle,_rgba(255,255,255,0.04)_0%,_transparent_70%)] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-20 lg:mb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/[0.05] backdrop-blur-md mb-5 sm:mb-6"
          >
            <Droplets className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.3em] text-white/90 font-medium font-sans">
              Our Story
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="text-[30px] sm:text-5xl md:text-6xl font-light text-white font-serif tracking-tight leading-[1.15] sm:leading-tight"
          >
            Where <strong className="font-semibold italic text-amber-200">Artistry</strong> Meets{" "}
            <strong className="font-semibold text-white">Essence</strong>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-4 sm:mt-6 text-sm sm:text-base md:text-lg text-white/70 font-light leading-relaxed sm:tracking-wide px-1 sm:px-0"
          >
            We are passionate curators of the world's most exceptional fragrances. Each scent in our collection is a carefully crafted masterpiece, designed to capture moments, evoke deep memories, and reflect the signature presence of who you are.
          </motion.p>
        </div>

        {/* 3 Luxury Feature Cards with 3D Hover Lift */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8 lg:gap-10">
          {features.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: index * 0.15 }}
                whileHover={{ y: -10, transition: { duration: 0.3 } }}
                className="group relative px-6 py-7 sm:p-10 rounded-3xl bg-white/[0.04] backdrop-blur-md transform-gpu will-change-transform border border-white/10 hover:border-amber-400/40 shadow-[0_10px_30px_rgba(0,0,0,0.3)] hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-500 overflow-hidden flex flex-col items-center text-center"
              >
                {/* Subtle Hover Gradient Glow */}
                <div className="absolute inset-0 bg-gradient-to-b from-amber-400/[0.06] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                {/* Halo Icon Wrapper with Pulsing Glow */}
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-white/10 to-white/5 border border-white/20 flex items-center justify-center mb-5 sm:mb-8 group-hover:scale-110 group-hover:border-amber-300/60 transition-all duration-500 shadow-[inset_0_2px_8px_rgba(255,255,255,0.15)]">
                  <Icon className="w-7 h-7 sm:w-8 sm:h-8 text-amber-200 group-hover:text-amber-100 transition-colors" />
                </div>

                {/* Card Highlight Badge */}
                <span className="text-[10px] uppercase tracking-[0.25em] text-amber-300/80 font-mono mb-2 sm:mb-3">
                  {item.highlight}
                </span>

                <h3 className="text-xl sm:text-2xl font-serif text-white font-medium mb-3 sm:mb-4 tracking-wide group-hover:text-amber-100 transition-colors">
                  {item.title}
                </h3>

                <p className="text-[13px] sm:text-sm text-white/65 font-light leading-relaxed max-w-xs sm:max-w-none">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Cartier / Yusuf Bhai Artisanal Heritage Callout */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mt-10 sm:mt-20 px-6 py-8 sm:p-12 rounded-3xl glass-panel-elevated text-center max-w-4xl mx-auto border border-amber-300/20"
        >
          <p className="text-sm sm:text-base md:text-lg italic font-serif text-amber-100/90 leading-relaxed">
            “True perfumery is neither chemistry nor fashion. It is the sacred art of bottling an emotion and letting it whisper for hours upon the skin.”
          </p>
          <span className="block mt-4 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] sm:tracking-[0.3em] leading-relaxed text-white/50 font-sans">
            ATRAB AROMATICS • Master Formulation Philosophy
          </span>
        </motion.div>

      </div>
    </section>
  );
}
