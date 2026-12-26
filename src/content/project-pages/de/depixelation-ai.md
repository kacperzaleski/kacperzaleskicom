---
title: "Depixelation-CNN in PyTorch"
description: "Ein kleines Convolutional Neural Network in PyTorch, das verpixelte Bereiche in Graustufenbildern rekonstruiert, trainiert auf 64×64-Fotos."
---

## Die Aufgabe

Ein Teil eines Fotos ist verpixelt. Das Netz bekommt das ganze Bild und sagt
voraus, was vorher dort war.

## Trainingsdaten

Die Trainingspaare entstehen laufend neu. Jedes Foto wird auf 64×64 Pixel
zugeschnitten und in Graustufen umgewandelt, dann wird darin ein zufälliges
Rechteck verpixelt. Position, Größe und Blockgröße variieren. Das Original
liefert die richtige Antwort.

## Das Netz

Drei Convolutional Layer mit 32 Filtern der Größe 3×3 und ReLU, danach ein Output
Layer. Der Input hat zwei Kanäle: das Bild und eine Maske, die markiert, welche
Pixel noch original sind.

Der Loss (mittlerer quadratischer Fehler) zählt nur die verpixelten Pixel. Sonst
würde das Netz vor allem dafür belohnt, zu kopieren, was es ohnehin schon sieht.

## Grenzen

Bei so kleinen Layern sieht jeder Pixel nur ein paar Pixel rundherum. Das Netz
kann Blockkanten glätten und Strukturen aus der Nähe fortsetzen, aber keine
Details zurückholen, die weg sind.
