---
title: "geobench: AI-Modelle auf der leeren Karte"
description: "geobench testet Vision-Language-Modelle auf leeren Karten: Kennen, sehen oder treffen sie das richtige Land? Mit öffentlichem Quiz als Vergleich."
---

## Die Frage

Ein AI-Modell soll auf einer Karte ohne Beschriftung auf Moldau klicken und trifft
daneben. Aber warum? Vielleicht weiß es nicht, wo Moldau liegt, erkennt es auf der
Karte nicht oder weiß beides und klickt trotzdem falsch. Eine einzelne Punktzahl
kann das nicht unterscheiden.

## Die Aufgaben

| Aufgabe     | Was das Modell bekommt                         | Was getestet wird         |
| ----------- | ---------------------------------------------- | ------------------------- |
| Roter Punkt | Eine leere Fläche mit einem Punkt              | Kann es überhaupt zielen? |
| Lage        | Nur Text: einen Punkt im Land nennen           | Wissen                    |
| Nachbarn    | Nur Text: die Nachbarländer aufzählen          | Wissen                    |
| Nummern     | Eine Karte, auf der jedes Land eine Nummer hat | Erkennt es das Land?      |
| Klick       | Eine leere Karte und einen Ländernamen         | Alles zusammen            |

Alle Aufgaben verwenden dieselben Länder, die Ergebnisse lassen sich also Land für
Land vergleichen.

## Damit es fair bleibt

- Die Karten entstehen aus offenen Daten (Natural Earth) und werden danach
  eingefroren. Auf einer veränderten Karte startet kein Durchlauf.
- Ein perfekter und ein zufälliger Spieler laufen durch dieselbe Pipeline. Der
  erste muss 100 % erreichen, der zweite zeigt, was reines Glück bringt.
- Eine Antwort, die sich nicht auslesen lässt, zählt extra und nicht als falsch.

## Der Vergleich mit Menschen

Das öffentliche Quiz verwendet dieselben Karten: ein Ländername, ein Klick.
Gespeichert werden weder Name noch E-Mail oder Standort.

## Stand

In Arbeit. Ergebnisse folgen, sobald es genug Durchläufe gibt.
