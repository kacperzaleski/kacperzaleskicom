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

Each of the four runs twice, once directly on pixels and once in the compressed
(latent) space of an autoencoder. That makes eight models.

A U-Net trained with plain mean squared error serves as the reference. It is
also the blurry estimate that PMRF starts from.

## How they are compared

- Every model trains on the same 64×64 slices of head and torso from autoPET.
- The test set is the same 296 slices from 12 patients who are not in the
  training data.
- About 89% of a PET image is close to zero, so an empty image already scores
  well on average. The errors are therefore also measured only where uptake is
  high.
- Confidence intervals are computed per patient, because slices from one patient
  are not independent.

## What came out

PMRF in pixel space made the most realistic images while staying reasonably
accurate. CPDM in pixel space is the opposite: closest to the real PET in
structure, but the least realistic of all.

**In pixel space:**

| Model            |    SSIM ↑ | SSIM lesions ↑ |    FID ↓ |     KID ↓ |
| ---------------- | --------: | -------------: | -------: | --------: |
| U-Net            |     0.907 |          0.536 |     77.4 |     0.037 |
| CPDM             | **0.925** |      **0.535** |     91.5 |     0.055 |
| Concat diffusion |     0.850 |          0.470 |     60.4 |     0.017 |
| Concat flow      |     0.817 |          0.466 |     47.3 |     0.011 |
| PMRF             |     0.890 |          0.457 | **41.8** | **0.008** |

**In latent space:**

| Model            | SSIM ↑ | SSIM lesions ↑ | FID ↓ | KID ↓ |
| ---------------- | -----: | -------------: | ----: | ----: |
| U-Net            |  0.867 |          0.442 |  61.3 | 0.023 |
| CPDM             |  0.868 |          0.449 |  59.8 | 0.023 |
| Concat diffusion |  0.811 |          0.371 |  62.8 | 0.019 |
| Concat flow      |  0.852 |          0.401 |  56.7 | 0.019 |
| PMRF             |  0.859 |          0.427 |  56.0 | 0.018 |

SSIM measures structural similarity to the real PET. FID and KID measure how
realistic the images look as a whole. Bold is the best generative model.

- **Starting point.** Both flows are the same method and differ in where they
  start. Starting from the blurry estimate instead of noise lowers FID from 47.3
  to 41.8. The KID gap between the two is not statistically significant after
  correction. PMRF's lead over both diffusion models in pixel space is.
- **Hand-designed maps.** CPDM's attention and attenuation maps improve structure
  in lesions, but not realism.
- **Pixel or latent space.** Pixel space gives better lesion structure for all
  four architectures. For realism it helps the flows, makes no clear difference
  for concat diffusion and hurts CPDM.

As far as I know, PMRF had not been used for CT-to-PET before. The details,
including all statistical tests, are in the [thesis (PDF)](https://github.com/kacperzaleski/practical-work-CT2PET/blob/main/thesis/Zaleski_Kacper-Thesis-BSc-CT2PET_Translation.pdf).

## Limits

- **Uptake is too low.** Every model finds where uptake is better than how strong
  it is. In lesions they reach only about 40 to 55% of the real value.
- **Little data.** Training used 5,000 slices from 25 patients on a CPU. All of
  them had the tracer FDG, while 5 of the 12 test patients had a different one
  (PSMA).
- **Low resolution.** At 64×64 pixels, none of this is ready for clinical use. The
  results compare architectures under the same conditions.
