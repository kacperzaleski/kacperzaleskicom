---
title: "GraphRAG explorer for Austrian banks"
description: "A GraphRAG explorer for Austrian banking: 22 Wikipedia articles as a Neo4j knowledge graph, answers with sources, and a test against plain vector RAG."
---

## What it does

- **Explore:** search for a bank, owner or regulator and expand its connections
  by clicking. Ownership edges show years and stakes.
- **Connect:** find the shortest path between any two entities, without an LLM.
- **Ask:** ask a question in plain English and get an answer with sources. The
  edges it used light up in the graph.
- **Insights:** influential owners (PageRank), bridges between groups, and
  clusters of banks that belong together.

![The Ask view: a question about the Austrian Trade Union Federation and GoldenTree, the answer with sources, and the path through BAWAG highlighted in the graph](../bankgraphexplorer-ask.png)

## How it works

1. **Building the graph.** An LLM reads each text chunk and fills in a fixed form:
   entities, relations and a quote as evidence. Code checks that the quote really
   is in the text and merges different names for the same thing. The result is
   726 entities and 585 relations in Neo4j.
2. **Finding the evidence.** Plain code combines vector search, keyword search
   (BM25) and paths in the graph. A small reranker picks the best passages. The
   LLM never writes a database query.
3. **Answering.** The LLM gets the graph facts and passages and cites them.
   Citations of passages it never saw are removed.

## Does the graph help?

Not measurably for the answers. On 28 questions written from the articles, graph
mode got 24 right and plain vector RAG 23. On 8 harder questions about hidden
connections it was 2 against 3. With so few questions, these differences are
noise, and graph mode uses more tokens.

The graph is worth it for what accuracy doesn't measure: exploring, following
every fact back to its sentence, and spotting extraction mistakes.
