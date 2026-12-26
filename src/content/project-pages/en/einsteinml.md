---
title: "EinsteinML: study assistant for JKU AI"
description: "EinsteinML is a study assistant for the AI degrees at JKU Linz: a knowledge graph as a game map, LLM questions that find gaps, and a study path."
---

## The idea

You sit in front of an assignment and something is missing, but you don't know
what. EinsteinML knows what each topic builds on. It works out which of those
foundations you already have and shows the way to your next deadline.

## The map

Topics are levels, grouped into worlds, one per course. What you have already
cleared is on the left. Assignments stand on the right as boss towers with their
due dates.

![EinsteinML's path view: levels joined by dotted lines, cleared ones ticked, with the player's character at the current course](../einsteinml-path.png)

## How it finds gaps

It asks one hard question first. If you can answer it, it goes no deeper. If you
can't, it works back through the prerequisites until it finds the point where an
explanation should start.

The knowledge graph itself is curated and stays the same for everyone. Only the
path through it changes with what you have shown you know.

## Status

In progress. Without an LLM key, parts of the app fall back to offline versions.
