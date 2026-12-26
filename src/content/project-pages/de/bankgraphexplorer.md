---
title: "GraphRAG-Explorer für österreichische Banken"
description: "GraphRAG zum österreichischen Bankwesen: 22 Wikipedia-Artikel als Knowledge Graph in Neo4j, Antworten mit Quellen und ein Vergleich mit reinem Vektor-RAG."
---

## Was es kann

- **Erkunden:** nach einer Bank, einem Eigentümer oder einer Aufsichtsbehörde
  suchen und Verbindungen per Klick aufklappen. Eigentümerkanten zeigen Jahre und
  Anteile.
- **Verbinden:** den kürzesten Weg zwischen zwei Entitäten finden, ganz ohne LLM.
- **Fragen:** eine Frage auf Englisch stellen und eine Antwort mit Quellen
  bekommen. Die verwendeten Kanten leuchten im Graphen auf.
- **Einblicke:** einflussreiche Eigentümer (PageRank), Brücken zwischen Gruppen
  und Cluster von Banken, die zusammengehören.

![Die Ansicht „Ask“: eine Frage zum ÖGB und GoldenTree, die Antwort mit Quellen und der markierte Weg über die BAWAG im Graphen](../bankgraphexplorer-ask.png)

## Wie es funktioniert

1. **Graph bauen.** Ein LLM liest jeden Textabschnitt und füllt ein festes
   Formular aus: Entitäten, Relationen und ein Zitat als Beleg. Code prüft, ob
   das Zitat wirklich im Text steht, und führt verschiedene Namen für dasselbe
   zusammen. Das Ergebnis sind 726 Entitäten und 585 Relationen in Neo4j.
2. **Belege finden.** Normaler Code kombiniert Vektorsuche, Stichwortsuche (BM25)
   und Pfade im Graphen. Ein kleiner Reranker wählt die besten Passagen aus. Das
   LLM schreibt nie selbst eine Datenbankabfrage.
3. **Antworten.** Das LLM bekommt die Fakten aus dem Graphen und die Passagen und
   zitiert sie. Zitate von Passagen, die es nie gesehen hat, werden entfernt.

## Bringt der Graph etwas?

Für die Antworten nicht messbar. Bei 28 Fragen, die aus den Artikeln geschrieben
wurden, lag der Graph-Modus 24-mal richtig und reines Vektor-RAG 23-mal. Bei 8
schwierigeren Fragen zu versteckten Verbindungen stand es 2 zu 3. Bei so wenigen
Fragen ist das Rauschen, und der Graph-Modus braucht mehr Tokens.

Der Graph lohnt sich für das, was die Trefferquote nicht misst: erkunden, jeden
Fakt bis zum Satz zurückverfolgen und Fehler bei der Extraktion entdecken.
