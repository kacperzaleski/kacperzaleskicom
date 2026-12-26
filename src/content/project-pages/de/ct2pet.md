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

Jedes der vier läuft zweimal, einmal direkt auf Pixeln und einmal im komprimierten
(latenten) Raum eines Autoencoders. Das ergibt acht Modelle.

Als Referenz dient ein U-Net, das nur den mittleren quadratischen Fehler
minimiert. Es liefert auch die unscharfe Schätzung, bei der PMRF startet.

## Wie verglichen wird

- Alle Modelle trainieren auf denselben 64×64-Schichten von Kopf und Rumpf aus
  autoPET.
- Getestet wird auf denselben 296 Schichten von 12 Patientinnen und Patienten, die
  nicht in den Trainingsdaten vorkommen.
- Rund 89 % eines PET-Bilds sind fast null, deshalb schneidet im Schnitt schon
  ein leeres Bild gut ab. Der Fehler wird daher zusätzlich nur dort gemessen, wo
  die Aufnahme hoch ist.
- Konfidenzintervalle werden pro Person berechnet, weil Schichten derselben
  Person nicht unabhängig sind.

## Was herauskam

PMRF im Pixelraum erzeugte die realistischsten Bilder und blieb dabei
einigermaßen genau. CPDM im Pixelraum ist das Gegenteil: in der Struktur am
nächsten am echten PET, aber am wenigsten realistisch.

**Im Pixelraum:**

| Modell           |    SSIM ↑ | SSIM Läsionen ↑ |    FID ↓ |     KID ↓ |
| ---------------- | --------: | --------------: | -------: | --------: |
| U-Net            |     0,907 |           0,536 |     77,4 |     0,037 |
| CPDM             | **0,925** |       **0,535** |     91,5 |     0,055 |
| Concat-Diffusion |     0,850 |           0,470 |     60,4 |     0,017 |
| Concat-Flow      |     0,817 |           0,466 |     47,3 |     0,011 |
| PMRF             |     0,890 |           0,457 | **41,8** | **0,008** |

**Im latenten Raum:**

| Modell           | SSIM ↑ | SSIM Läsionen ↑ | FID ↓ | KID ↓ |
| ---------------- | -----: | --------------: | ----: | ----: |
| U-Net            |  0,867 |           0,442 |  61,3 | 0,023 |
| CPDM             |  0,868 |           0,449 |  59,8 | 0,023 |
| Concat-Diffusion |  0,811 |           0,371 |  62,8 | 0,019 |
| Concat-Flow      |  0,852 |           0,401 |  56,7 | 0,019 |
| PMRF             |  0,859 |           0,427 |  56,0 | 0,018 |

SSIM misst die strukturelle Ähnlichkeit zum echten PET. FID und KID messen, wie
realistisch die Bilder insgesamt wirken. Fett ist das beste generative Modell.

- **Startpunkt.** Beide Flows sind dieselbe Methode und unterscheiden sich darin,
  wo sie starten. Der Start bei der unscharfen Schätzung statt bei Rauschen senkt
  den FID von 47,3 auf 41,8. Der KID-Abstand zwischen den beiden ist nach
  Korrektur nicht statistisch signifikant. Der Vorsprung von PMRF auf beide
  Diffusionsmodelle im Pixelraum ist es.
- **Karten von Hand.** Die Attention- und Schwächungskarten von CPDM verbessern
  die Struktur in Läsionen, aber nicht den Realismus.
- **Pixelraum oder latenter Raum.** Der Pixelraum liefert bei allen vier
  Architekturen bessere Strukturen in Läsionen. Beim Realismus hilft er den
  Flows, macht bei Concat-Diffusion keinen klaren Unterschied und schadet CPDM.

Soweit ich weiß, wurde PMRF davor noch nicht für CT-zu-PET verwendet. Alle Details
samt statistischen Tests stehen in der [Bachelorarbeit (PDF, Englisch)](https://github.com/kacperzaleski/practical-work-CT2PET/blob/main/thesis/Zaleski_Kacper-Thesis-BSc-CT2PET_Translation.pdf).

## Grenzen

- **Zu schwache Aufnahme.** Alle Modelle treffen besser, wo Tracer aufgenommen
  wird, als wie viel. In Läsionen erreichen sie nur etwa 40 bis 55 % des echten
  Werts.
- **Wenig Daten.** Trainiert wurde auf einer CPU mit 5.000 Schichten von 25
  Personen. Alle hatten den Tracer FDG, 5 der 12 Testpersonen aber einen anderen
  (PSMA).
- **Geringe Auflösung.** Bei 64×64 Pixeln ist nichts davon klinisch einsetzbar. Die
  Ergebnisse vergleichen Architekturen unter gleichen Bedingungen.
