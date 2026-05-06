'use strict'

// Redirect all console output to stderr so only the file path reaches stdout
const _log = (...a) => process.stderr.write(a.join(' ') + '\n')
console.log   = _log
console.info  = _log
console.warn  = (...a) => process.stderr.write('[WARN] ' + a.join(' ') + '\n')
console.error = (...a) => process.stderr.write('[ERR] '  + a.join(' ') + '\n')

const PptxGenJS       = require('pptxgenjs')
const React           = require('react')
const ReactDOMServer  = require('react-dom/server')
const sharp           = require('sharp')
const fa              = require('react-icons/fa')
const fs              = require('fs')
const os              = require('os')
const path            = require('path')

// ─── Design System ──────────────────────────────────────────────────────────
const C = {
  dark:    '0D1117',
  card:    '161B22',
  card2:   '21262D',
  accent:  '7C6AF7',
  accent2: '4F46E5',
  white:   'E6EDF3',
  muted:   '8B949E',
  green:   '3FB950',
  amber:   'D29922',
  border:  '30363D',
  red:     'F85149',
  cyan:    '22D3EE',
}

// ─── Icon helper ─────────────────────────────────────────────────────────────
async function iconPng(IconComponent, colorHex, size = 256) {
  try {
    const svgStr = ReactDOMServer.renderToStaticMarkup(
      React.createElement(IconComponent, { color: '#' + colorHex, size })
    )
    const buf = await sharp(Buffer.from(svgStr)).resize(size, size).png().toBuffer()
    return 'image/png;base64,' + buf.toString('base64')
  } catch (e) {
    process.stderr.write('iconPng(' + colorHex + ') error: ' + e.message + '\n')
    return null
  }
}

// ─── Shared helpers ──────────────────────────────────────────────────────────

/** Add a slide section title with an accent underline bar */
function addSlideTitle(slide, text) {
  slide.addText(text, {
    x: 0.3, y: 0.12, w: 9.4, h: 0.65,
    fontFace: 'Calibri', fontSize: 26, bold: true,
    color: C.white, align: 'right', rtlMode: true, valign: 'middle',
  })
  slide.addShape('rect', {
    x: 8.5, y: 0.8, w: 1.2, h: 0.04,
    fill: { color: C.accent }, line: { type: 'none' },
  })
}

/** Decorative translucent accent circles (styled mode only) */
function addDecoCircles(slide) {
  slide.addShape('ellipse', {
    x: 7.6, y: -1.4, w: 4.0, h: 4.0,
    fill: { color: C.accent, transparency: 88 }, line: { type: 'none' },
  })
  slide.addShape('ellipse', {
    x: -1.2, y: 3.8, w: 2.8, h: 2.8,
    fill: { color: C.accent, transparency: 85 }, line: { type: 'none' },
  })
}

/** Small numbered badge in top-right corner (styled mode) */
function addBadge(slide, num, color) {
  slide.addShape('rect', {
    x: 9.45, y: 0.14, w: 0.36, h: 0.36,
    fill: { color }, line: { type: 'none' },
  })
  slide.addText(String(num), {
    x: 9.45, y: 0.14, w: 0.36, h: 0.36,
    fontFace: 'Calibri', fontSize: 12, bold: true,
    color: C.white, align: 'center', valign: 'middle',
  })
}

/** Standard card shadow for styled mode */
const CARD_SHADOW = { type: 'outer', color: '000000', opacity: 0.3, blur: 8, offset: 3, angle: 135 }

// ─── SLIDE 1 — Title ─────────────────────────────────────────────────────────
async function buildSlide1(pptx, content, styled) {
  const slide = pptx.addSlide()
  slide.background = { color: C.dark }

  // Decorative circles
  slide.addShape('ellipse', {
    x: 7.2, y: -1.8, w: 5.0, h: 5.0,
    fill: { color: C.accent, transparency: styled ? 86 : 94 }, line: { type: 'none' },
  })
  slide.addShape('ellipse', {
    x: -1.8, y: 3.4, w: 3.5, h: 3.5,
    fill: { color: C.accent, transparency: styled ? 83 : 94 }, line: { type: 'none' },
  })

  // Search icon
  const searchImg = await iconPng(fa.FaSearch, C.accent, 256)
  if (searchImg) {
    const sz = styled ? 1.1 : 0.9
    slide.addImage({ data: searchImg, x: 0.5, y: 0.35, w: sz, h: sz })
  }

  // Project name
  slide.addText(content.projectName || 'Sherlock v3', {
    x: 0.4, y: styled ? 1.6 : 1.5, w: 9.2, h: styled ? 1.55 : 1.3,
    fontFace: 'Calibri', fontSize: styled ? 52 : 44, bold: true,
    color: C.white, align: 'right', rtlMode: true, valign: 'middle',
  })

  // Tagline
  slide.addText(content.tagline || '', {
    x: 0.4, y: styled ? 3.15 : 2.9, w: 9.2, h: 0.7,
    fontFace: 'Calibri', fontSize: styled ? 22 : 19, bold: false,
    color: C.accent, align: 'right', rtlMode: true, valign: 'middle',
  })

  // Divider
  slide.addShape('rect', {
    x: 0.4, y: styled ? 3.9 : 3.68, w: 9.2, h: 0.025,
    fill: { color: C.border }, line: { type: 'none' },
  })

  // Description line
  slide.addText('פלטפורמת בינת מפרטים — שרלוק מנתח, מסכם ומייצא מידע עסקי וטכני', {
    x: 0.4, y: styled ? 3.96 : 3.75, w: 9.2, h: 0.65,
    fontFace: 'Calibri', fontSize: 14, bold: false,
    color: C.muted, align: 'right', rtlMode: true, valign: 'middle',
  })

  // Footer
  slide.addText('Demo Presentation · 2025', {
    x: 0.4, y: 5.2, w: 4.5, h: 0.3,
    fontFace: 'Calibri', fontSize: 11, color: C.muted, align: 'left', valign: 'middle',
  })
  slide.addText('שרלוק v3', {
    x: 5.3, y: 5.2, w: 4.5, h: 0.3,
    fontFace: 'Calibri', fontSize: 11, bold: true,
    color: C.accent, align: 'right', rtlMode: true, valign: 'middle',
  })
}

// ─── SLIDE 2 — הבעיה ─────────────────────────────────────────────────────────
async function buildSlide2(pptx, content, styled) {
  const slide = pptx.addSlide()
  slide.background = { color: C.dark }
  if (styled) addDecoCircles(slide)
  addSlideTitle(slide, 'הבעיה')
  if (styled) addBadge(slide, 2, C.amber)

  const cardDefs = [
    { icon: fa.FaFileAlt,        iconColor: C.amber,  barColor: C.amber  },
    { icon: fa.FaComments,       iconColor: C.accent, barColor: C.accent },
    { icon: fa.FaProjectDiagram, iconColor: C.red,    barColor: C.red    },
  ]

  const cardW = 3.0, cardH = 4.0, cardY = 1.0, gap = 0.25, mx = 0.25

  for (let i = 0; i < 3; i++) {
    const x = mx + i * (cardW + gap)
    const { icon, iconColor, barColor } = cardDefs[i]

    // Support both { title, body } objects and plain strings
    const raw = (content.problem || [])[i] || {}
    const cardTitle = typeof raw === 'object' ? (raw.title || '') : String(raw).split(' ').slice(0, 3).join(' ')
    const cardBody  = typeof raw === 'object' ? (raw.body  || '') : String(raw)

    // Card body
    slide.addShape('rect', {
      x, y: cardY, w: cardW, h: cardH,
      fill: { color: C.card }, line: { color: C.border, width: 1 },
      ...(styled ? { shadow: { ...CARD_SHADOW } } : {}),
    })
    // Top accent bar
    slide.addShape('rect', {
      x, y: cardY, w: cardW, h: 0.11,
      fill: { color: barColor }, line: { type: 'none' },
    })

    // Icon
    const img = await iconPng(icon, iconColor, 128)
    if (img) slide.addImage({ data: img, x: x + (cardW - 0.55) / 2, y: cardY + 0.22, w: 0.55, h: 0.55 })

    // Title (explicit field or first 3 words)
    slide.addText(cardTitle, {
      x: x + 0.12, y: cardY + 0.9, w: cardW - 0.24, h: 0.6,
      fontFace: 'Calibri', fontSize: 15, bold: true,
      color: C.white, align: 'center', rtlMode: true, wrap: true,
    })

    // Body text
    slide.addText(cardBody, {
      x: x + 0.14, y: cardY + 1.55, w: cardW - 0.28, h: 2.3,
      fontFace: 'Calibri', fontSize: 13, bold: false,
      color: C.muted, align: 'right', rtlMode: true, wrap: true, valign: 'top',
    })
  }
}

// ─── SLIDE 3 — הפתרון ────────────────────────────────────────────────────────
async function buildSlide3(pptx, content, styled) {
  const slide = pptx.addSlide()
  slide.background = { color: C.dark }
  if (styled) addDecoCircles(slide)
  addSlideTitle(slide, 'הפתרון')
  if (styled) addBadge(slide, 3, C.accent)

  // Left: brain circle
  const cX = 0.25, cY = 1.1, cD = 3.2
  slide.addShape('ellipse', {
    x: cX, y: cY, w: cD, h: cD,
    fill: { color: C.accent, transparency: styled ? 78 : 86 }, line: { type: 'none' },
  })
  const brainImg = await iconPng(fa.FaBrain, C.accent, 256)
  if (brainImg) {
    const sz = 1.3
    slide.addImage({ data: brainImg, x: cX + (cD - sz) / 2, y: cY + (cD - sz) / 2, w: sz, h: sz })
  }
  slide.addText('Single Source of Truth', {
    x: cX, y: cY + cD + 0.08, w: cD, h: 0.4,
    fontFace: 'Calibri', fontSize: 12, bold: true,
    color: C.accent, align: 'center',
  })

  // Right: 4 feature cards
  const rX = 3.7, rW = 6.0
  const featureIcons = [fa.FaLayerGroup, fa.FaRobot, fa.FaGlobe, fa.FaShieldAlt]
  const rowH = 0.82, rowGap = styled ? 0.1 : 0.07

  for (let i = 0; i < 4; i++) {
    const y = 1.05 + i * (rowH + rowGap)

    // Support both { title, body } objects and plain strings
    const raw = (content.solution || [])[i] || {}
    const solTitle = typeof raw === 'object' ? (raw.title || '') : ''
    const solBody  = typeof raw === 'object' ? (raw.body  || '') : String(raw)
    const hasTitle = solTitle.length > 0

    slide.addShape('rect', {
      x: rX, y, w: rW, h: rowH,
      fill: { color: C.card }, line: { color: C.border, width: 1 },
      ...(styled ? { shadow: { ...CARD_SHADOW } } : {}),
    })
    // Left accent border
    slide.addShape('rect', {
      x: rX, y, w: 0.055, h: rowH,
      fill: { color: C.accent }, line: { type: 'none' },
    })
    // Icon
    const img = await iconPng(featureIcons[i], C.accent, 96)
    if (img) slide.addImage({ data: img, x: rX + 0.13, y: y + (rowH - 0.38) / 2, w: 0.38, h: 0.38 })
    // Title (bold) + body, or just body if no title
    if (hasTitle) {
      slide.addText(solTitle, {
        x: rX + 0.62, y: y + 0.04, w: rW - 0.72, h: 0.34,
        fontFace: 'Calibri', fontSize: 13, bold: true,
        color: C.white, align: 'right', rtlMode: true, valign: 'top',
      })
      slide.addText(solBody, {
        x: rX + 0.62, y: y + 0.38, w: rW - 0.72, h: rowH - 0.38,
        fontFace: 'Calibri', fontSize: 11.5, bold: false,
        color: C.muted, align: 'right', rtlMode: true, valign: 'top', wrap: true,
      })
    } else {
      slide.addText(solBody, {
        x: rX + 0.62, y, w: rW - 0.72, h: rowH,
        fontFace: 'Calibri', fontSize: 13.5, bold: false,
        color: C.white, align: 'right', rtlMode: true, valign: 'middle', wrap: true,
      })
    }
  }
}

// ─── SLIDE 4 — ארכיטקטורה ────────────────────────────────────────────────────
async function buildSlide4(pptx, content, styled) {
  const slide = pptx.addSlide()
  slide.background = { color: C.dark }
  if (styled) addDecoCircles(slide)
  addSlideTitle(slide, 'ארכיטקטורה')
  if (styled) addBadge(slide, 4, C.green)

  const arch = content.architecture || {}
  const cols = [
    { label: 'Frontend',   sublabel: 'React + Tailwind', color: C.cyan,   items: arch.frontend || [] },
    { label: 'Backend',    sublabel: 'FastAPI + Python',  color: C.accent, items: arch.backend  || [] },
    { label: 'AI Engine',  sublabel: 'Claude Sonnet',     color: C.green,  items: arch.ai       || [] },
  ]

  const cW = 3.0, cH = 4.1, cY = 1.05, gap = 0.25, mx = 0.25

  for (let i = 0; i < 3; i++) {
    const { label, sublabel, color, items } = cols[i]
    const x = mx + i * (cW + gap)

    slide.addShape('rect', {
      x, y: cY, w: cW, h: cH,
      fill: { color: C.card }, line: { color: C.border, width: 1 },
      ...(styled ? { shadow: { ...CARD_SHADOW } } : {}),
    })
    // Top colored bar
    slide.addShape('rect', {
      x, y: cY, w: cW, h: 0.1,
      fill: { color }, line: { type: 'none' },
    })
    // Label
    slide.addText(label, {
      x: x + 0.1, y: cY + 0.12, w: cW - 0.2, h: 0.48,
      fontFace: 'Calibri', fontSize: 18, bold: true,
      color, align: 'center',
    })
    // Sublabel
    slide.addText(sublabel, {
      x: x + 0.1, y: cY + 0.6, w: cW - 0.2, h: 0.32,
      fontFace: 'Calibri', fontSize: 11, bold: false,
      color: C.muted, align: 'center',
    })
    // Divider
    slide.addShape('rect', {
      x: x + 0.18, y: cY + 0.95, w: cW - 0.36, h: 0.02,
      fill: { color: C.border }, line: { type: 'none' },
    })
    // Bullet items
    for (let j = 0; j < Math.min(3, items.length); j++) {
      slide.addText(
        [{ text: items[j] || '', options: { bullet: true } }],
        {
          x: x + 0.12, y: cY + 1.08 + j * 0.9, w: cW - 0.24, h: 0.82,
          fontFace: 'Calibri', fontSize: 13, bold: false,
          color: C.white, align: 'right', rtlMode: true, wrap: true, valign: 'top',
        }
      )
    }
  }
}

// ─── SLIDE 5 — נקודות גישה ל-API ─────────────────────────────────────────────
async function buildSlide5(pptx, content, styled) {
  const slide = pptx.addSlide()
  slide.background = { color: C.dark }
  if (styled) addDecoCircles(slide)
  addSlideTitle(slide, 'נקודות גישה ל-API')
  if (styled) addBadge(slide, 5, C.accent)

  const METHOD_COLOR = { GET: C.green, POST: C.accent, PUT: C.amber, PATCH: C.amber, DELETE: C.red }
  const endpoints = (content.endpoints || []).slice(0, 8)
  const rowH = 0.49, rowGap = styled ? 0.1 : 0.07, startY = 1.05

  for (let i = 0; i < endpoints.length; i++) {
    const raw = endpoints[i]
    const y = startY + i * (rowH + rowGap)

    // Support both { method, path, description } objects and plain strings
    let method, epPath, desc
    if (raw && typeof raw === 'object') {
      method = (raw.method || 'GET').toUpperCase()
      epPath  = raw.path || ''
      desc    = raw.description || ''
    } else {
      const s = String(raw || '')
      const m = s.match(/^([A-Z]+)\s+(\S+)(?:\s*[—–-]+\s*(.+))?/)
      method = m ? m[1] : 'GET'
      epPath  = m ? m[2] : s
      desc    = m ? (m[3] || '') : ''
    }
    const color  = METHOD_COLOR[method] || C.muted

    // Row background
    slide.addShape('rect', {
      x: 0.25, y, w: 9.5, h: rowH,
      fill: { color: C.card }, line: { color: C.border, width: 1 },
      ...(styled ? { shadow: { type: 'outer', color: '000000', opacity: 0.15, blur: 4, offset: 2, angle: 135 } } : {}),
    })
    // METHOD badge
    slide.addShape('rect', {
      x: 0.32, y: y + 0.065, w: 0.74, h: rowH - 0.13,
      fill: { color }, line: { type: 'none' },
    })
    slide.addText(method, {
      x: 0.32, y: y + 0.065, w: 0.74, h: rowH - 0.13,
      fontFace: 'Calibri', fontSize: 10, bold: true,
      color: C.white, align: 'center', valign: 'middle',
    })
    // Path (LTR, monospace)
    slide.addText(epPath, {
      x: 1.14, y, w: 3.6, h: rowH,
      fontFace: 'Courier New', fontSize: 13, bold: false,
      color: C.white, align: 'left', valign: 'middle',
    })
    // Description (RTL)
    if (desc) {
      slide.addText(desc, {
        x: 4.9, y, w: 4.7, h: rowH,
        fontFace: 'Calibri', fontSize: 12, bold: false,
        color: C.muted, align: 'right', rtlMode: true, valign: 'middle', wrap: true,
      })
    }
  }
}

// ─── SLIDE 6 — צעדים הבאים ────────────────────────────────────────────────────
async function buildSlide6(pptx, content, styled) {
  const slide = pptx.addSlide()
  slide.background = { color: C.dark }
  if (styled) addDecoCircles(slide)
  addSlideTitle(slide, 'צעדים הבאים')
  if (styled) addBadge(slide, 6, C.green)

  const phases = [
    { label: 'שלב 1', color: C.green  },
    { label: 'שלב 2', color: C.accent },
    { label: 'שלב 3', color: C.cyan   },
  ]
  const nextSteps = content.nextSteps || []
  const cW = 3.0, cH = 4.1, cY = 1.05, gap = 0.25, mx = 0.25

  for (let i = 0; i < 3; i++) {
    const { label, color } = phases[i]
    const x = mx + i * (cW + gap)
    const text = nextSteps[i] || ''

    slide.addShape('rect', {
      x, y: cY, w: cW, h: cH,
      fill: { color: C.card }, line: { color: C.border, width: 1 },
      ...(styled ? { shadow: { ...CARD_SHADOW } } : {}),
    })
    // Top bar
    slide.addShape('rect', {
      x, y: cY, w: cW, h: 0.1,
      fill: { color }, line: { type: 'none' },
    })
    // Phase badge
    const bW = 1.15, bH = 0.42
    slide.addShape('rect', {
      x: x + (cW - bW) / 2, y: cY + 0.2, w: bW, h: bH,
      fill: { color, transparency: styled ? 74 : 84 },
      line: { color, width: 1 },
    })
    slide.addText(label, {
      x: x + (cW - bW) / 2, y: cY + 0.2, w: bW, h: bH,
      fontFace: 'Calibri', fontSize: 13, bold: true,
      color, align: 'center', valign: 'middle',
    })
    // Content
    slide.addText(text, {
      x: x + 0.16, y: cY + 0.82, w: cW - 0.32, h: 3.1,
      fontFace: 'Calibri', fontSize: 14, bold: false,
      color: C.white, align: 'right', rtlMode: true, wrap: true, valign: 'top',
    })
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────
async function main() {
  let raw = ''
  for await (const chunk of process.stdin) raw += chunk

  const { content, style } = JSON.parse(raw)
  const styled = style === 'styled'

  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_16x9'
  pptx.title  = content.projectName || 'Sherlock v3'
  pptx.author = 'Sherlock v3'

  await buildSlide1(pptx, content, styled)
  await buildSlide2(pptx, content, styled)
  await buildSlide3(pptx, content, styled)
  await buildSlide4(pptx, content, styled)
  await buildSlide5(pptx, content, styled)
  await buildSlide6(pptx, content, styled)

  const outPath = path.join(os.tmpdir(), 'sherlock_' + Date.now() + '.pptx')
  await pptx.writeFile({ fileName: outPath })

  if (!fs.existsSync(outPath)) throw new Error('writeFile did not produce: ' + outPath)

  // Only the file path goes to stdout
  process.stdout.write(outPath + '\n')
}

main().catch(err => {
  process.stderr.write('FATAL: ' + err.message + '\n' + (err.stack || '') + '\n')
  process.exit(1)
})
