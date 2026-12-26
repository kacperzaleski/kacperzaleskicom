---
title: "CT-to-PET with diffusion and flow models"
description: "Bachelor's thesis at JKU Linz: comparing diffusion and flow models (CPDM, PMRF) that generate PET images from CT scans on the autoPET dataset."
---

## The problem

A CT scan shows anatomy. A PET scan shows where the body takes up a radioactive
tracer, for example in tumours. PET needs that tracer and a second scanner, so
the question is how much of a PET image can be generated from the CT alone.

There is no single right answer: many PET images fit the same CT. A model that
minimises pixel error averages over all of them and gets blurry. A model that
aims for realistic images invents detail and drifts from the true values. This
is the perception–distortion trade-off, and the thesis compares where different
generative models end up on it.

## The models

| Model            | Type                                          | How the CT gets in                                                   |
| ---------------- | --------------------------------------------- | -------------------------------------------------------------------- |
| CPDM (WACV 2025) | Brownian-bridge diffusion                     | The process runs from CT to PET, plus attention and attenuation maps |
| Concat diffusion | Standard conditional diffusion (DDPM)         | Extra input channels                                                 |
| Concat flow      | Rectified flow, starts from noise             | Extra input channel                                                  |
| PMRF             | Rectified flow, starts from a blurry estimate | Through that estimate                                                |

A U-Net trained with plain mean squared error serves as the reference. It is
also the blurry estimate that PMRF starts from.

## How they are compared

- Every model trains on the same 64×64 slices of head and torso from autoPET.
- The test set is the same slices from 12 patients who are not in the training
  data.
- About 89% of a PET image is close to zero, so an empty image already scores
  well on average. The errors are therefore also measured only where uptake is
  high.
- Confidence intervals are computed per patient, because slices from one patient
  are not independent.

## What came out

- PMRF generated the most realistic images, with the lowest FID and KID.
- Its lead over the other flow model on those metrics is not statistically
  significant.
- The U-Net has low pixel error, but its images are visibly blurry.
- CPDM's hand-designed attention and attenuation maps did not make its images
  more realistic than plain concatenation did.

## Limits

Everything was trained on a CPU at 64×64 pixels, and the test set is small. The
results say how the architectures compare under the same conditions, not that any
of them is ready for clinical use.
