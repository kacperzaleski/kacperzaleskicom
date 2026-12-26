---
title: "geobench: AI models on a blank map"
description: "geobench tests vision-language models on blank maps: do they know, see or click the right country? With a public quiz as the human baseline."
---

## The question

Ask an AI model to click on Moldova on a map without labels, and it may miss. But
why? It might not know where Moldova is, not recognise it on the map, or know
both and still click in the wrong place. A single score can't tell these apart.

## The tasks

| Task       | What the model gets                  | What it tests                 |
| ---------- | ------------------------------------ | ----------------------------- |
| Red dot    | An empty canvas with a dot to click  | Can it point at all?          |
| Location   | Text only: name a point in a country | Knowledge                     |
| Neighbours | Text only: list the land neighbours  | Knowledge                     |
| Numbers    | A map with every country numbered    | Can it recognise the country? |
| Click      | A blank map and a country name       | Everything together           |

All tasks use the same countries, so the results can be compared country by
country.

## Keeping it fair

- The maps are drawn from open data (Natural Earth) and frozen once built. A run
  refuses to start on a map that was changed.
- A perfect player and a random one run through the same pipeline. The first has
  to score 100%, the second shows what pure luck gets you.
- An answer that can't be read counts separately, not as a wrong answer.

## The human baseline

The public quiz uses the same maps: one country name, one click. It stores no
name, email or location.

## Status

In progress. Results will follow once there are enough runs.
