---
title: "Depixelation CNN in PyTorch"
description: "A small convolutional network in PyTorch that restores pixelated regions of grayscale images, trained on randomly pixelated 64×64 photos."
---

## The task

Part of a photo is pixelated. The network gets the whole image and predicts what
was there before.

## Training data

Training pairs are made on the fly. Each photo is cropped to 64×64 pixels and
turned to grayscale, then a random rectangle in it is pixelated. Position, size
and the coarseness of the blocks vary. The original supplies the correct answer.

## The network

Three convolutional layers with 32 filters of 3×3 and ReLU, followed by an output
layer. It gets two channels: the image, and a mask that marks which pixels are
still original.

The loss (mean squared error) only counts the pixelated pixels. Otherwise the
network would mostly be rewarded for copying what it can already see.

## Limits

With layers this small, each pixel only sees a few pixels around it. The network
can smooth out block edges and continue nearby structures, but it can't bring
back detail that is gone.
