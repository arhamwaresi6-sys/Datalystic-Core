'use client'

import { useEffect, useRef } from 'react'

/**
 * Hero visual: an illustrative k-means run. Random points start uncoloured,
 * centroids move until they settle, and points take on their cluster's tone.
 * Purely decorative (aria-hidden) and static under prefers-reduced-motion.
 */
export function ClusterField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

    // seeded RNG so the composition is stable between visits
    let seed = 20261216
    const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
    const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand())

    const K = 4
    const truth = [[0.24, 0.32], [0.7, 0.24], [0.62, 0.72], [0.2, 0.76]]
    const pts = Array.from({ length: 220 }, (_, i) => {
      const c = truth[i % K]!
      return { x: c[0]! + gauss() * 0.075, y: c[1]! + gauss() * 0.075, k: -1, t: 0 }
    })
    let cents = [[0.48, 0.5], [0.52, 0.46], [0.5, 0.54], [0.46, 0.48]].map(([x, y]) => ({ x: x!, y: y!, tx: x!, ty: y! }))

    const css = getComputedStyle(document.documentElement)
    const rgb = (v: string) => `rgb(${css.getPropertyValue(v).trim().split(/\s+/).join(',')})`
    const palette = () => [rgb('--accent'), rgb('--signal'), rgb('--warn'), rgb('--ink')]

    function step() {
      pts.forEach((p) => {
        let best = 0, bd = Infinity
        cents.forEach((c, i) => { const d = (p.x - c.tx) ** 2 + (p.y - c.ty) ** 2; if (d < bd) { bd = d; best = i } })
        p.k = best
      })
      cents = cents.map((c, i) => {
        const mine = pts.filter((p) => p.k === i)
        if (!mine.length) return c
        return { ...c, tx: mine.reduce((s, p) => s + p.x, 0) / mine.length, ty: mine.reduce((s, p) => s + p.y, 0) / mine.length }
      })
    }

    let w = 0, h = 0
    function resize() {
      const r = canvas!.getBoundingClientRect()
      const dpr = Math.min(devicePixelRatio || 1, 2)
      w = r.width; h = r.height
      canvas!.width = w * dpr; canvas!.height = h * dpr
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    function draw(progress: number) {
      const colors = palette()
      ctx!.clearRect(0, 0, w, h)
      const s = Math.min(w, h)
      const ox = (w - s) / 2, oy = (h - s) / 2
      pts.forEach((p) => {
        const c = cents[p.k]
        const assigned = p.k >= 0 && progress > 0
        if (assigned && c && progress > 0.35) {
          ctx!.strokeStyle = colors[p.k]!.replace('rgb', 'rgba').replace(')', ',0.10)')
          ctx!.beginPath(); ctx!.moveTo(ox + p.x * s, oy + p.y * s); ctx!.lineTo(ox + c.x * s, oy + c.y * s); ctx!.stroke()
        }
        ctx!.fillStyle = assigned ? colors[p.k]! : rgb('--muted')
        ctx!.globalAlpha = assigned ? 0.85 : 0.45
        ctx!.beginPath(); ctx!.arc(ox + p.x * s, oy + p.y * s, 2.4, 0, Math.PI * 2); ctx!.fill()
      })
      ctx!.globalAlpha = 1
      cents.forEach((c, i) => {
        ctx!.fillStyle = rgb('--surface')
        ctx!.strokeStyle = colors[i]!
        ctx!.lineWidth = 2
        ctx!.beginPath(); ctx!.arc(ox + c.x * s, oy + c.y * s, 7, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke()
      })
    }

    if (reduce) {
      for (let i = 0; i < 12; i++) step()
      cents.forEach((c) => { c.x = c.tx; c.y = c.ty })
      draw(1)
      return () => ro.disconnect()
    }

    // One orchestrated sequence: ~8 iterations over ~5s, then rest.
    let raf = 0, iter = 0, last = performance.now(), progress = 0
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now
      cents.forEach((c) => { c.x += (c.tx - c.x) * Math.min(dt * 4, 1); c.y += (c.ty - c.y) * Math.min(dt * 4, 1) })
      progress = Math.min(progress + dt / 4, 1)
      const settled = cents.every((c) => Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) < 0.002)
      if (settled && iter < 8) { step(); iter++ }
      draw(progress)
      if (iter < 8 || !settled) raf = requestAnimationFrame(tick)
    }
    const start = setTimeout(() => { step(); iter = 1; raf = requestAnimationFrame(tick) }, 500)
    draw(0)

    const obs = new MutationObserver(() => draw(progress))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => { clearTimeout(start); cancelAnimationFrame(raf); ro.disconnect(); obs.disconnect() }
  }, [])

  return <canvas ref={ref} aria-hidden className="size-full" />
}
