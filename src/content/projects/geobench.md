---
# No public repo: everything on the card comes from this file.
title: geobench
tagline: Do AI models know, see or click the right country on a blank map?
status: wip
featured: false
language: Python
updated: 2026-12-12 # shown on the card, also used for sorting
tags: [benchmark, vision-language models, geography, Playwright]
demo_url: https://geobench.kacperzaleski.com
demo_label: Take the quiz
# The card uses src/components/project-art/geobench.astro.
# German texts (TODO(kacper): review). Missing fields fall back to English.
de:
  tagline: Kennen, sehen oder treffen AI-Modelle das richtige Land auf einer leeren Karte?
  demo_label: Zum Quiz
  body: >-
    Ein Benchmark, der Vision-Language-Modelle auf einer leeren Karte ein Land
    anklicken lässt. Getrennte Aufgaben zeigen, ob ein Fehler am Wissen, am
    Sehen oder am Zielen liegt. Das öffentliche Quiz sammelt Antworten von
    Menschen zum Vergleich.
---

A benchmark that asks vision-language models to click a named country on a blank
map. Separate tasks show whether a miss comes from knowledge, vision or
pointing. The public quiz collects human answers to compare against.
