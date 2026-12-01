"""
scripts/generate_ppt.py - Generates an 11-slide academic PowerPoint presentation
(Times New Roman, JECRC University reference structure, 3-5 minute pace with speaker notes)
for the Verity Forensic Intelligence Engine project.
"""

from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# Academic JECRC-inspired Palette (Crisp White + Crimson/Maroon + Dark Slate)
BG_WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BG_TINT = RGBColor(0xF8, 0xFA, 0xFC)       # Soft slate tint for cards
CRIMSON = RGBColor(0x99, 0x1B, 0x1B)       # JECRC Crimson
CRIMSON_LIGHT = RGBColor(0xFE, 0xF2, 0xF2) # Light crimson tint
SLATE_DARK = RGBColor(0x1E, 0x29, 0x3B)    # Primary dark text
SLATE_MUTED = RGBColor(0x47, 0x55, 0x69)   # Secondary text
BORDER_GRAY = RGBColor(0xCB, 0xD5, 0xE1)   # Subtle card border
EMERALD = RGBColor(0x04, 0x78, 0x57)
NAVY = RGBColor(0x1E, 0x3A, 0x8A)

FONT_FAMILY = "Times New Roman"


def set_bg(slide, color=BG_WHITE):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_speaker_notes(slide, notes_text: str):
    notes_slide = slide.notes_slide
    tf = notes_slide.notes_text_frame
    tf.text = notes_text


def add_academic_header(slide, title_text: str, slide_num: int, total_slides: int = 11):
    # Top crimson bar
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.1))
    bar.fill.solid()
    bar.fill.fore_color.rgb = CRIMSON
    bar.line.fill.background()

    # Title text
    tb = slide.shapes.add_textbox(Inches(0.65), Inches(0.32), Inches(10.5), Inches(0.6))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_top = 0
    p = tf.paragraphs[0]
    r = p.add_run()
    r.text = title_text
    r.font.name = FONT_FAMILY
    r.font.size = Pt(28)
    r.font.bold = True
    r.font.color.rgb = CRIMSON

    # Right university tag
    tag = slide.shapes.add_textbox(Inches(10.2), Inches(0.38), Inches(2.5), Inches(0.45))
    tf_tag = tag.text_frame
    p_tag = tf_tag.paragraphs[0]
    p_tag.alignment = PP_ALIGN.RIGHT
    r_tag = p_tag.add_run()
    r_tag.text = "JECRC UNIVERSITY\nDept. of CSE (2025-26)"
    r_tag.font.name = FONT_FAMILY
    r_tag.font.size = Pt(10)
    r_tag.font.bold = True
    r_tag.font.color.rgb = SLATE_MUTED

    # Divider line
    div = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.65), Inches(0.98), Inches(12.03), Inches(0.025))
    div.fill.solid()
    div.fill.fore_color.rgb = BORDER_GRAY
    div.line.fill.background()

    # Footer
    f_box = slide.shapes.add_textbox(Inches(0.65), Inches(7.05), Inches(12.03), Inches(0.3))
    tf_f = f_box.text_frame
    tf_f.margin_left = 0
    p_f = tf_f.paragraphs[0]
    r_f = p_f.add_run()
    r_f.text = f"Verity: Grounded Document Intelligence  |  Major Project Presentation  |  Slide {slide_num} of {total_slides}"
    r_f.font.name = FONT_FAMILY
    r_f.font.size = Pt(10)
    r_f.font.color.rgb = SLATE_MUTED


def add_box(slide, left, top, width, height, title=None, bullets=None, accent=CRIMSON, bg=BG_TINT, stat=None):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    shape.adjustments[0] = 0.03
    shape.fill.solid()
    shape.fill.fore_color.rgb = bg
    shape.line.color.rgb = BORDER_GRAY
    shape.line.width = Pt(1)

    # Left accent stripe
    stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top + 0.1), Inches(0.07), Inches(height - 0.2))
    stripe.fill.solid()
    stripe.fill.fore_color.rgb = accent
    stripe.line.fill.background()

    tb = slide.shapes.add_textbox(Inches(left + 0.22), Inches(top + 0.15), Inches(width - 0.35), Inches(height - 0.25))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_top = 0

    first = True
    if stat:
        p = tf.paragraphs[0]
        first = False
        r = p.add_run()
        r.text = stat
        r.font.name = FONT_FAMILY
        r.font.size = Pt(26)
        r.font.bold = True
        r.font.color.rgb = accent
        p.space_after = Pt(2)

    if title:
        p = tf.paragraphs[0] if first else tf.add_paragraph()
        first = False
        r = p.add_run()
        r.text = title
        r.font.name = FONT_FAMILY
        r.font.size = Pt(16)
        r.font.bold = True
        r.font.color.rgb = SLATE_DARK
        p.space_after = Pt(6)

    if bullets:
        for b in bullets:
            p = tf.paragraphs[0] if first else tf.add_paragraph()
            first = False
            p.space_after = Pt(5)
            if isinstance(b, tuple):
                lead, rest = b
                r1 = p.add_run()
                r1.text = "• " + lead + " "
                r1.font.name = FONT_FAMILY
                r1.font.size = Pt(13)
                r1.font.bold = True
                r1.font.color.rgb = SLATE_DARK
                r2 = p.add_run()
                r2.text = rest
                r2.font.name = FONT_FAMILY
                r2.font.size = Pt(13)
                r2.font.color.rgb = SLATE_MUTED
            else:
                r = p.add_run()
                r.text = "• " + b
                r.font.name = FONT_FAMILY
                r.font.size = Pt(13)
                r.font.color.rgb = SLATE_MUTED


def build_presentation(output_path: Path):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]
    TOTAL = 11

    # =========================================================================
    # SLIDE 1: TITLE SLIDE (JECRC University Academic Format)
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, BG_WHITE)

    # Top and bottom crimson banners
    top_b = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.25))
    top_b.fill.solid()
    top_b.fill.fore_color.rgb = CRIMSON
    top_b.line.fill.background()

    bot_b = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(7.25), Inches(13.333), Inches(0.25))
    bot_b.fill.solid()
    bot_b.fill.fore_color.rgb = CRIMSON
    bot_b.line.fill.background()

    # University Header
    u_box = s1.shapes.add_textbox(Inches(1.0), Inches(0.65), Inches(11.33), Inches(1.1))
    tf_u = u_box.text_frame
    tf_u.word_wrap = True
    p_u1 = tf_u.paragraphs[0]
    p_u1.alignment = PP_ALIGN.CENTER
    r_u1 = p_u1.add_run()
    r_u1.text = "JECRC UNIVERSITY"
    r_u1.font.name = FONT_FAMILY
    r_u1.font.size = Pt(34)
    r_u1.font.bold = True
    r_u1.font.color.rgb = CRIMSON

    p_u2 = tf_u.add_paragraph()
    p_u2.alignment = PP_ALIGN.CENTER
    r_u2 = p_u2.add_run()
    r_u2.text = "BUILD YOUR WORLD  |  DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING"
    r_u2.font.name = FONT_FAMILY
    r_u2.font.size = Pt(13)
    r_u2.font.bold = True
    r_u2.font.color.rgb = SLATE_MUTED

    # Project Title Box
    t_card = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.2), Inches(2.05), Inches(10.93), Inches(2.25))
    t_card.adjustments[0] = 0.04
    t_card.fill.solid()
    t_card.fill.fore_color.rgb = CRIMSON_LIGHT
    t_card.line.color.rgb = CRIMSON
    t_card.line.width = Pt(1.5)

    t_box = s1.shapes.add_textbox(Inches(1.5), Inches(2.2), Inches(10.33), Inches(1.95))
    tf_t = t_box.text_frame
    tf_t.word_wrap = True
    p_t0 = tf_t.paragraphs[0]
    p_t0.alignment = PP_ALIGN.CENTER
    r_t0 = p_t0.add_run()
    r_t0.text = "Major Project Presentation On"
    r_t0.font.name = FONT_FAMILY
    r_t0.font.size = Pt(16)
    r_t0.font.italic = True
    r_t0.font.color.rgb = SLATE_DARK
    p_t0.space_after = Pt(8)

    p_t1 = tf_t.add_paragraph()
    p_t1.alignment = PP_ALIGN.CENTER
    r_t1 = p_t1.add_run()
    r_t1.text = "“VERITY: Grounded Document Intelligence, 3D Entity Graph & Contradiction Analysis”"
    r_t1.font.name = FONT_FAMILY
    r_t1.font.size = Pt(24)
    r_t1.font.bold = True
    r_t1.font.color.rgb = CRIMSON

    # Presented By & Guide Columns
    p_left = s1.shapes.add_textbox(Inches(1.2), Inches(4.75), Inches(5.2), Inches(1.8))
    tf_pl = p_left.text_frame
    tf_pl.word_wrap = True
    pl1 = tf_pl.paragraphs[0]
    rl1 = pl1.add_run()
    rl1.text = "Presented By:"
    rl1.font.name = FONT_FAMILY
    rl1.font.size = Pt(15)
    rl1.font.bold = True
    rl1.font.color.rgb = CRIMSON
    pl2 = tf_pl.add_paragraph()
    rl2 = pl2.add_run()
    rl2.text = "[Student Name / Team Members]\n[Roll No. e.g. 24BCON123]\nSession: 2025 - 2026"
    rl2.font.name = FONT_FAMILY
    rl2.font.size = Pt(14)
    rl2.font.color.rgb = SLATE_DARK

    p_right = s1.shapes.add_textbox(Inches(6.93), Inches(4.75), Inches(5.2), Inches(1.8))
    tf_pr = p_right.text_frame
    tf_pr.word_wrap = True
    pr1 = tf_pr.paragraphs[0]
    pr1.alignment = PP_ALIGN.RIGHT
    rr1 = pr1.add_run()
    rr1.text = "Under the Guidance of:"
    rr1.font.name = FONT_FAMILY
    rr1.font.size = Pt(15)
    rr1.font.bold = True
    rr1.font.color.rgb = CRIMSON
    pr2 = tf_pr.add_paragraph()
    pr2.alignment = PP_ALIGN.RIGHT
    rr2 = pr2.add_run()
    rr2.text = "[Guide Name]\nAssistant Professor\nDepartment of CSE, JECRC University"
    rr2.font.name = FONT_FAMILY
    rr2.font.size = Pt(14)
    rr2.font.color.rgb = SLATE_DARK

    add_speaker_notes(s1, "[0:00 - 0:20] Good morning everyone. Today we present Verity, a Grounded Document Intelligence Engine built to extract entities, timelines, 3D knowledge graphs, and verified contradictions from large PDF dossiers with zero hallucinations.")

    # =========================================================================
    # SLIDE 2: CONTENTS
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    set_bg(s2)
    add_academic_header(s2, "Contents", 2, TOTAL)

    contents_left = [
        ("1. Introduction & Problem Statement", "Motivation & limitations of naive LLM wrappers"),
        ("2. System Design & Architecture", "Full-stack 7-stage pipeline & SQLite FTS5 layout"),
        ("3. Methodology", "Prompt engineering techniques (CoVe, CoT, Two-Pass, RRF)"),
        ("4. Tools & Technology Used", "Python, FastAPI, React, Three.js, Gemini & Ollama"),
    ]
    contents_right = [
        ("5. Roles & Responsibilities", "Module ownership across team members"),
        ("6. Implementation", "Hybrid search, local/cloud toggle, 3D graph & dossier export"),
        ("7. Results & Benchmarks", "100% extraction recall, 1.00 F1, 0% hallucination rate"),
        ("8. Conclusion, Future Scope & References", "Limitations, future upgrades & IEEE citations"),
    ]
    add_box(s2, 0.65, 1.35, 5.85, 5.3, title="Part I: Design & Methodology", bullets=contents_left, accent=CRIMSON)
    add_box(s2, 6.83, 1.35, 5.85, 5.3, title="Part II: Implementation & Evaluation", bullets=contents_right, accent=NAVY)
    add_speaker_notes(s2, "[0:20 - 0:35] Here is our agenda covering the problem, our 7-stage prompt-engineered architecture, implementation highlights, empirical benchmarks, and conclusion.")

    # =========================================================================
    # SLIDE 3: INTRODUCTION & PROBLEM STATEMENT
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    set_bg(s3)
    add_academic_header(s3, "Introduction & Problem Statement", 3, TOTAL)

    add_box(s3, 0.65, 1.25, 12.03, 1.45, title="Background & Motivation",
            bullets=[
                ("The Challenge:", "Legal, investigative, and multi-volume PDFs contain dense narratives, hidden entity links, relative dates, and conflicting testimonies."),
                ("The Verity Solution:", "Upload PDFs, ask questions in plain English, and receive verified entities, 3D graphs, timelines, contradictions, and verbatim citations.")
            ], accent=NAVY, bg=BG_TINT)

    add_box(s3, 0.65, 2.95, 5.85, 1.85, title="1. Extraction & Quote Hallucinations",
            bullets=["Naive zero-shot prompts invent facts, miss key entities (phones/amounts), and alter source quotes."], accent=CRIMSON)
    add_box(s3, 6.83, 2.95, 5.85, 1.85, title="2. Temporal Collapse & Relative Dates",
            bullets=["LLMs fail to anchor relative markers ('the next evening') across multi-document timelines."], accent=CRIMSON)
    add_box(s3, 0.65, 5.0, 5.85, 1.85, title="3. Unverified Contradictions",
            bullets=["Single-pass detectors flag benign logistics differences while missing true mutual exclusivity."], accent=CRIMSON)
    add_box(s3, 6.83, 5.0, 5.85, 1.85, title="4. Retrieval Drops & API Quotas",
            bullets=["Pure vector/naive search misses exact rare names across 20+ PDFs; cloud APIs hit rate limits."], accent=CRIMSON)
    add_speaker_notes(s3, "[0:35 - 1:05] Raw investigative PDFs suffer from four major LLM failure modes: hallucinated quotes, broken timelines, noisy contradiction flags, and dropped rare entity names in large corpora. Verity solves all four by treating prompts as the core engineering product.")

    # =========================================================================
    # SLIDE 4: SYSTEM DESIGN & ARCHITECTURE
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    set_bg(s4)
    add_academic_header(s4, "System Design & 7-Stage Pipeline", 4, TOTAL)

    # Visual 7-Stage Flow Boxes (Top row 1-4, Bottom row 5-7)
    stages_top = [
        ("Stage 1: Ingest", "PyMuPDF + SQLite FTS5\n500c overlapping chunks"),
        ("Stage 2: Extract", "v1 → v2 → v3 CoVe\nPydantic JSON Entities"),
        ("Stage 3: Link", "NetworkX + Three.js\n3D Force Entity Graph"),
        ("Stage 4: Timeline", "Chain-of-Thought\nChronological Sorting"),
    ]
    for idx, (st_title, st_desc) in enumerate(stages_top):
        x = 0.65 + idx * 3.08
        add_box(s4, x, 1.35, 2.8, 1.85, title=st_title, bullets=[st_desc], accent=NAVY, bg=BG_TINT)

    stages_bot = [
        ("Stage 5: Contradict", "Two-Pass Adversarial Audit\nPass 1 Recall → Pass 2 Verify"),
        ("Stage 6: Hybrid Q&A", "FTS5 + Semantic RRF\nNegative Constraint Guard"),
        ("Stage 7: Eval & Export", "Precision / Recall / F1\nMD & Print-Ready PDF"),
    ]
    for idx, (st_title, st_desc) in enumerate(stages_bot):
        x = 0.65 + idx * 4.1
        add_box(s4, x, 3.5, 3.83, 1.85, title=st_title, bullets=[st_desc], accent=CRIMSON, bg=CRIMSON_LIGHT)

    add_box(s4, 0.65, 5.6, 12.03, 1.25, title="Full-Stack Data Flow",
            bullets=[("Architecture:", "React + TypeScript + Three.js Frontend  ↔  FastAPI REST Backend  ↔  SQLite (Relational + FTS5)  ↔  Unified LLM Client (Gemini / Ollama)")],
            accent=EMERALD, bg=BG_TINT)
    add_speaker_notes(s4, "[1:05 - 1:40] Our system design follows a modular 7-stage pipeline. Stage 1 ingests PDFs into SQLite with FTS5 indexing; Stage 2 extracts typed entities; Stage 3 builds a 3D knowledge graph; Stage 4 synthesizes a CoT timeline; Stage 5 runs two-pass contradiction detection; Stage 6 executes hybrid RAG Q&A; and Stage 7 compiles benchmarks and exportable dossiers.")

    # =========================================================================
    # SLIDE 5: METHODOLOGY (PROMPT ENGINEERING)
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    set_bg(s5)
    add_academic_header(s5, "Methodology: Core Prompt & Retrieval Techniques", 5, TOTAL)

    rows = [
        ("Pipeline Stage", "Engineering Technique", "How It Solves Naive LLM Failures"),
        ("Extraction (v1→v3)", "Few-Shot + Chain-of-Verification (CoVe)", "Drafts candidates, self-audits verbatim substrings, and filters stopword noise."),
        ("Timeline Synthesis", "Separated Chain-of-Thought (CoT)", "Forces explicit temporal deduction before JSON emission to anchor relative dates."),
        ("Contradictions", "Two-Pass Self-Consistency", "Pass 1 maximizes recall; Pass 2 adversarially prunes non-mutually-exclusive claims."),
        ("Hybrid Retrieval", "SQLite FTS5 + Reciprocal Rank Fusion", "Merges exact BM25 keyword matches with semantic overlap (k=60) across 20+ PDFs."),
        ("Grounded Q&A", "Negative Constraint + Red-Teaming", "Outputs 'Not found in documents.' when unsupported; 100% trap defense."),
    ]
    tbl_s = s5.shapes.add_table(len(rows), 3, Inches(0.65), Inches(1.35), Inches(12.03), Inches(5.35))
    tbl = tbl_s.table
    tbl.columns[0].width = Inches(2.5)
    tbl.columns[1].width = Inches(3.7)
    tbl.columns[2].width = Inches(5.83)

    for r_i, row in enumerate(rows):
        for c_i, val in enumerate(row):
            cell = tbl.cell(r_i, c_i)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.fill.solid()
            cell.fill.fore_color.rgb = CRIMSON if r_i == 0 else (BG_TINT if r_i % 2 == 1 else BG_WHITE)
            p = cell.text_frame.paragraphs[0]
            r = p.add_run()
            r.text = val
            r.font.name = FONT_FAMILY
            r.font.size = Pt(14 if r_i == 0 else 13)
            r.font.bold = (r_i == 0 or c_i == 0)
            r.font.color.rgb = BG_WHITE if r_i == 0 else (CRIMSON if c_i == 0 else SLATE_DARK)

    add_speaker_notes(s5, "[1:40 - 2:15] Our methodology centers on five rigorous techniques: Chain-of-Verification for 100% verbatim extraction, separated Chain-of-Thought for chronological sorting, Two-Pass adversarial verification for contradictions, Hybrid FTS5 plus RRF for multi-volume search, and strict negative constraints for zero-hallucination Q&A.")

    # =========================================================================
    # SLIDE 6: TOOLS & TECHNOLOGY USED
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    set_bg(s6)
    add_academic_header(s6, "Tools & Technology Used", 6, TOTAL)

    add_box(s6, 0.65, 1.35, 5.85, 2.5, title="Backend & Data Persistence",
            bullets=[
                ("Language & API:", "Python 3.14, FastAPI, Uvicorn, Pydantic v2"),
                ("PDF & Graph:", "PyMuPDF (fitz) for deterministic chunking, NetworkX"),
                ("Database:", "SQLite3 with FTS5 Virtual Tables (unicode61 + BM25)")
            ], accent=NAVY)

    add_box(s6, 6.83, 1.35, 5.85, 2.5, title="AI & Unified LLM Layer",
            bullets=[
                ("Cloud Provider:", "Google Gemini API (gemini-3.1-flash-lite)"),
                ("Local Provider:", "Ollama REST API (qwen2.5:7b / llama3.1:8b)"),
                ("Offline Mode:", "Deterministic Simulator for air-gapped testing")
            ], accent=CRIMSON)

    add_box(s6, 0.65, 4.15, 5.85, 2.5, title="Frontend & 3D Visualization",
            bullets=[
                ("UI Stack:", "React 19, TypeScript, Vite 8, Tailwind CSS, Lucide Icons"),
                ("3D Engine:", "Three.js WebGL Force-Directed Constellation Graph"),
                ("Export:", "Markdown generator + Print-Ready CSS (@media print)")
            ], accent=EMERALD)

    add_box(s6, 6.83, 4.15, 5.85, 2.5, title="Testing & Quality Assurance",
            bullets=[
                ("Verification:", "Pytest API & Schema contract test suites"),
                ("Adversarial Suite:", "4-vector Red-Team trap benchmark"),
                ("Version Control:", "Git & GitHub with strict .env secret hygiene")
            ], accent=SLATE_DARK)

    add_speaker_notes(s6, "[2:15 - 2:35] On the technology side, the backend runs on Python, FastAPI, PyMuPDF, and SQLite FTS5. AI inference supports both Google Gemini and local Ollama models, while the frontend uses React, TypeScript, and Three.js for real-time 3D graph visualization.")

    # =========================================================================
    # SLIDE 7: IMPLEMENTATION HIGHLIGHTS
    # =========================================================================
    s7 = prs.slides.add_slide(blank)
    set_bg(s7)
    add_academic_header(s7, "Implementation: Key Modules Built", 7, TOTAL)

    add_box(s7, 0.65, 1.35, 5.85, 2.55, title="1. Hybrid Search (src/db.py & src/qa.py)",
            bullets=[
                "Synced chunks_fts virtual table indexes every PDF chunk automatically.",
                "Combines exact BM25 keyword ranks with semantic token overlap via RRF (k=60)."
            ], accent=EMERALD)

    add_box(s7, 6.83, 1.35, 5.85, 2.55, title="2. Local Ollama + Gemini Toggle (src/llm.py)",
            bullets=[
                "Unified call_llm() routes heavy multi-volume extraction locally with zero API quotas.",
                "TopBar status badge allows 1-click runtime switching between Cloud & Local."
            ], accent=NAVY)

    add_box(s7, 0.65, 4.15, 5.85, 2.55, title="3. 3D Intelligence Graph (EntityGraph3DCanvas)",
            bullets=[
                "Strong 3D repulsion, spherical collision radii, curved edges, and distance-faded glassmorphic labels.",
                "Includes Top-N slider, weight filter, and search focus mode."
            ], accent=CRIMSON)

    add_box(s7, 6.83, 4.15, 5.85, 2.55, title="4. One-Click Dossier Export (src/report.py)",
            bullets=[
                "Compiles entities, relationships, timeline, and contradictions with verbatim citations.",
                "Supports instant .md download and browser print-ready PDF view."
            ], accent=SLATE_DARK)

    add_speaker_notes(s7, "[2:35 - 3:05] In implementation, we built four standout modules: Hybrid FTS5 search so rare character names are never missed; a live Gemini-to-Ollama toggle for zero-quota local processing of 20+ PDFs; an interactive Three.js 3D entity graph; and a one-click Dossier Exporter for Markdown and print-ready PDFs.")

    # =========================================================================
    # SLIDE 8: ROLES & RESPONSIBILITIES
    # =========================================================================
    s8 = prs.slides.add_slide(blank)
    set_bg(s8)
    add_academic_header(s8, "Roles & Responsibilities", 8, TOTAL)

    roles_rows = [
        ("Member / Role", "Primary Responsibilities", "Key Deliverables"),
        ("[Member 1 - Backend & DB]", "FastAPI endpoints, PyMuPDF ingestion, SQLite FTS5 & Hybrid RRF", "src/api.py, src/ingest.py, src/db.py, src/qa.py"),
        ("[Member 2 - Prompt & Eval]", "Extraction ablation (v1-v3), CoT timeline, Two-pass contradictions", "src/prompts/*, src/extract.py, src/contradict.py, src/evaluate.py"),
        ("[Member 3 - Frontend & 3D]", "Minimalist Midnight UI, 3D Force Graph, Evidence Drawer, Dossier Modal", "frontend/src/*, EntityGraph3DCanvas.tsx, TopBar.tsx"),
        ("[Member 4 - LLM & QA]", "Unified Gemini/Ollama wrapper, Red-Team suite, Dossier PDF/MD export", "src/llm.py, src/report.py, src/redteam.py, tests/*"),
    ]
    rtbl_s = s8.shapes.add_table(len(roles_rows), 3, Inches(0.65), Inches(1.5), Inches(12.03), Inches(4.9))
    rtbl = rtbl_s.table
    rtbl.columns[0].width = Inches(3.2)
    rtbl.columns[1].width = Inches(5.0)
    rtbl.columns[2].width = Inches(3.83)

    for r_i, row in enumerate(roles_rows):
        for c_i, val in enumerate(row):
            cell = rtbl.cell(r_i, c_i)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.fill.solid()
            cell.fill.fore_color.rgb = CRIMSON if r_i == 0 else (BG_TINT if r_i % 2 == 1 else BG_WHITE)
            p = cell.text_frame.paragraphs[0]
            r = p.add_run()
            r.text = val
            r.font.name = FONT_FAMILY
            r.font.size = Pt(14 if r_i == 0 else 13)
            r.font.bold = (r_i == 0 or c_i == 0)
            r.font.color.rgb = BG_WHITE if r_i == 0 else (NAVY if c_i == 0 else SLATE_DARK)

    add_speaker_notes(s8, "[3:05 - 3:20] Work was cleanly divided across backend ingestion and FTS5 search, prompt engineering and evaluation, React/Three.js frontend visualization, and unified LLM integration with red-team testing.")

    # =========================================================================
    # SLIDE 9: RESULTS & EMPIRICAL BENCHMARKS
    # =========================================================================
    s9 = prs.slides.add_slide(blank)
    set_bg(s9)
    add_academic_header(s9, "Results & Empirical Benchmarks", 9, TOTAL)

    add_box(s9, 0.65, 1.35, 2.85, 2.15, stat="100.0%", title="Extraction Recall", bullets=["+75.7% jump from v1 (24.3%) to v2/v3 CoVe."], accent=EMERALD)
    add_box(s9, 3.71, 1.35, 2.85, 2.15, stat="1.00 F1", title="Contradictions", bullets=["100% Precision & Recall on Pass 2 verified conflicts."], accent=CRIMSON)
    add_box(s9, 6.77, 1.35, 2.85, 2.15, stat="0.0%", title="Hallucination Rate", bullets=["100% Red-Team defense on unanswerable queries."], accent=NAVY)
    add_box(s9, 9.83, 1.35, 2.85, 2.15, stat="100.0%", title="Citation Fidelity", bullets=["Exact substring match verified in raw PDF text."], accent=EMERALD)

    add_box(s9, 0.65, 3.85, 12.03, 2.9, title="Observations & Multi-Volume Stress Testing",
            bullets=[
                ("The Blackwood Heist (12 PDFs, 44 Citations):", "100% schema pass rate; caught all 4 planted conflicts (Oct 24 vs 25 travel, 22:31 vault swipe, $45k vs $75k escrow, denied call log)."),
                ("Multi-Volume Novels (Mushoku Tensei Vol. 18-24):", "Stage-level logging eliminated silent truncation; alias merging & stopword filtering produced clean 3D character graphs."),
                ("Hybrid FTS5 + RRF Retrieval:", "Exact rare character names and dates consistently surface in top-5 chunks across large multi-PDF cases.")
            ], accent=CRIMSON, bg=CRIMSON_LIGHT)

    add_speaker_notes(s9, "[3:20 - 3:55] Empirically, on The Blackwood Heist benchmark, extraction recall jumped from 24.3% to 100%, contradiction F1 reached 1.00, hallucination rate dropped to 0%, and 100% of citations matched verbatim. We also stress-tested multi-volume PDFs (Volumes 18-24), confirming clean entity normalization and fast FTS5 retrieval.")

    # =========================================================================
    # SLIDE 10: CONCLUSION, LIMITATIONS & FUTURE SCOPE
    # =========================================================================
    s10 = prs.slides.add_slide(blank)
    set_bg(s10)
    add_academic_header(s10, "Conclusion, Limitations & Future Scope", 10, TOTAL)

    add_box(s10, 0.65, 1.35, 12.03, 1.5, title="Conclusion",
            bullets=["Verity demonstrates that structured prompt engineering (CoVe, CoT, Two-Pass Verification) paired with Hybrid FTS5 retrieval and local Ollama execution transforms LLMs into reliable, auditable forensic assistants."],
            accent=EMERALD, bg=BG_TINT)

    add_box(s10, 0.65, 3.1, 5.85, 3.65, title="Current Limitations",
            bullets=[
                ("OCR Scan Quality:", "Exact verbatim matching requires clean PDF text layers; noisy image scans reduce quote alignment."),
                ("Context Saturation:", "Very large dossiers (>100 pages) rely heavily on top-k filtering to preserve attention."),
                ("Subtle Evasion:", "Implicit or idiomatic deception remains harder to flag than explicit numerical/date conflicts.")
            ], accent=CRIMSON)

    add_box(s10, 6.83, 3.1, 5.85, 3.65, title="Future Scope",
            bullets=[
                ("Multimodal Evidence:", "Integrate OCR (Tesseract/Vision) for scanned receipts, handwritten notes, and audio transcripts."),
                ("Semantic Vector Store:", "Add dense local embeddings alongside FTS5 for cross-lingual paraphrase matching."),
                ("Enterprise Collaboration:", "Role-based access control (RBAC) and encrypted multi-investigator case rooms.")
            ], accent=NAVY)

    add_speaker_notes(s10, "[3:55 - 4:25] In conclusion, Verity proves that grounded prompts plus hybrid search deliver trustworthy document analysis. Current limitations include scanned-PDF OCR dependency and subtle idiomatic evasion. For future scope, we plan multimodal OCR/audio ingestion and dense local embeddings.")

    # =========================================================================
    # SLIDE 11: REFERENCES & THANK YOU
    # =========================================================================
    s11 = prs.slides.add_slide(blank)
    set_bg(s11)
    add_academic_header(s11, "References", 11, TOTAL)

    refs = [
        "[1] J. Wei et al., 'Chain-of-Thought Prompting Elicits Reasoning in Large Language Models,' NeurIPS, 2022.",
        "[2] S. Dhuliawala et al., 'Chain-of-Verification Reduces Hallucination in Large Language Models,' ACL Findings, 2024.",
        "[3] P. Lewis et al., 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks,' NeurIPS, 2020.",
        "[4] G. Cormack, C. Clarke, and S. Buettcher, 'Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods,' SIGIR, 2009.",
        "[5] SQLite Consortium, 'SQLite FTS5 Extension Documentation,' https://www.sqlite.org/fts5.html.",
        "[6] FastAPI, PyMuPDF, Three.js, and Ollama Open-Source Documentation (2025-2026).",
    ]
    add_box(s11, 0.65, 1.35, 12.03, 3.8, title="Academic & Technical References (IEEE Format)", bullets=refs, accent=NAVY, bg=BG_TINT)

    # Thank You Banner
    ty = s11.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(2.5), Inches(5.45), Inches(8.33), Inches(1.25))
    ty.adjustments[0] = 0.08
    ty.fill.solid()
    ty.fill.fore_color.rgb = CRIMSON
    ty.line.fill.background()
    tf_ty = ty.text_frame
    tf_ty.word_wrap = True
    p_ty = tf_ty.paragraphs[0]
    p_ty.alignment = PP_ALIGN.CENTER
    r_ty1 = p_ty.add_run()
    r_ty1.text = "Thank You!\n"
    r_ty1.font.name = FONT_FAMILY
    r_ty1.font.size = Pt(28)
    r_ty1.font.bold = True
    r_ty1.font.color.rgb = BG_WHITE
    r_ty2 = p_ty.add_run()
    r_ty2.text = "Questions & Live Demo Ready"
    r_ty2.font.name = FONT_FAMILY
    r_ty2.font.size = Pt(14)
    r_ty2.font.color.rgb = CRIMSON_LIGHT

    add_speaker_notes(s11, "[4:25 - 4:35] These are our primary academic and technical references. Thank you—we are now open for your questions and a live demo.")

    prs.save(str(output_path))
    print(f"Successfully generated {TOTAL}-slide academic presentation at: {output_path}")


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parent.parent
    out = project_root / "Verity_Presentation_Report.pptx"
    build_presentation(out)
