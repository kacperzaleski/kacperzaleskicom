---
title: "CT zu PET mit Diffusions- und Flow-Modellen"
description: "Bachelorarbeit an der JKU Linz: Vergleich von Diffusions- und Flow-Modellen (CPDM, PMRF), die auf dem autoPET-Datensatz PET-Bilder aus CT-Aufnahmen erzeugen."
---

## Das Problem

Ein CT zeigt die Anatomie. Ein PET zeigt, wo der Körper einen radioaktiven
Tracer aufnimmt, zum Beispiel in Tumoren. Für ein PET braucht es diesen Tracer
und einen zweiten Scanner. Die Frage ist also, wie viel von einem PET-Bild sich
allein aus dem CT erzeugen lässt.

Eine einzige richtige Antwort gibt es nicht, denn zum selben CT passen viele
PET-Bilder. Ein Modell, das den Pixelfehler minimiert, mittelt über alle und
wird unscharf. Ein Modell, das realistische Bilder erzeugen soll, erfindet
Details und weicht von den echten Werten ab. Das ist der
Perception-Distortion-Trade-off, und die Arbeit vergleicht, wo verschiedene
generative Modelle dabei landen.

## Die Modelle

| Modell           | Typ                                                    | Wie das CT einfließt                                                    |
| ---------------- | ------------------------------------------------------ | ----------------------------------------------------------------------- |
| CPDM (WACV 2025) | Brownian-Bridge-Diffusion                              | Der Prozess läuft vom CT zum PET, dazu Attention- und Schwächungskarten |
| Concat-Diffusion | Klassische konditionierte Diffusion (DDPM)             | Zusätzliche Eingabekanäle                                               |
| Concat-Flow      | Rectified Flow, startet bei Rauschen                   | Zusätzlicher Eingabekanal                                               |
| PMRF             | Rectified Flow, startet bei einer unscharfen Schätzung | Über diese Schätzung                                                    |

Als Referenz dient ein U-Net, das nur den mittleren quadratischen Fehler
minimiert. Es liefert auch die unscharfe Schätzung, bei der PMRF startet.

## Wie verglichen wird

- Alle Modelle trainieren auf denselben 64×64-Schichten von Kopf und Rumpf aus
  autoPET.
- Getestet wird auf denselben Schichten von 12 Patientinnen und Patienten, die
  nicht in den Trainingsdaten vorkommen.
- Rund 89 % eines PET-Bilds sind fast null, deshalb schneidet im Schnitt schon
  ein leeres Bild gut ab. Der Fehler wird daher zusätzlich nur dort gemessen, wo
  die Aufnahme hoch ist.
- Konfidenzintervalle werden pro Person berechnet, weil Schichten derselben
  Person nicht unabhängig sind.

## Was herauskam

- PMRF erzeugte die realistischsten Bilder, mit den niedrigsten Werten bei FID
  und KID.
- Der Vorsprung auf das andere Flow-Modell ist bei diesen Metriken nicht
  statistisch signifikant.
- Das U-Net hat einen niedrigen Pixelfehler, seine Bilder sind aber sichtbar
  unscharf.
- Die von Hand entworfenen Attention- und Schwächungskarten von CPDM machten die
  Bilder nicht realistischer als einfache Konkatenation.

## Grenzen

Alles wurde auf einer CPU mit 64×64 Pixeln trainiert, und das Testset ist klein.
Die Ergebnisse zeigen, wie die Architekturen unter gleichen Bedingungen
abschneiden, nicht dass eine davon klinisch einsetzbar wäre.
