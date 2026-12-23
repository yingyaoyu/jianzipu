# Jianzipu Studio

[Open the interactive project](https://yingyaoyu.github.io/jianzipu/) · [Listen to Guqin Yin](https://yingyaoyu.github.io/jianzipu/#results/0/0) · [Explore historical scans](https://yingyaoyu.github.io/jianzipu/#segmentation/results)

An interactive study of Chinese guqin tablature by Yingyao Yu. Follow the four stages from page segmentation through gesture recognition, pitch and timing inference to sample-based rendering.

This repository hosts the portfolio website. It includes selected historical pages, experimental predictions and 36 playable visualizations. The player displays typeset transcriptions. The Guqin Yin case study follows a manual reading. The other 35 previews use corrected reference pitches by default. The optional rule estimates are experimental. The linked research pages give the evaluation protocol and denominators.

## How much of a performance does the score specify?

[Compare two phrasings of bar 20](https://yingyaoyu.github.io/jianzipu/#listen) in English or Chinese. Listen for the first slide. Both versions keep the second pluck on beat two. A uses the printed durations and B uses an earlier timing model. These clips use the same reviewed reading and sample bank as the full *Guqin Yin* player. The excerpts start at 42 seconds in the reference render and 38 seconds in the predicted render. Each runs for two seconds with a 40 ms fade, with 450 ms between examples in the comparison.

### Experiments

| Question | Finding | Evaluation |
| --- | --- | --- |
| [Locate the notation](https://yingyaoyu.github.io/jianzipu/#segmentation/results) | YOLO26s reached 98.74% AP50 | 205 pages, 12,144 regions |
| [Read a complete glyph](https://yingyaoyu.github.io/jianzipu/#recognition/results) | R10 matched 95.21% overall and 74.39% on unseen combinations | 4,276 verified crops including 488 unseen. The separate Real-JZ result was 52.67% on 2,339 images. |
| [Infer pitch](https://yingyaoyu.github.io/jianzipu/#generation/results) | V4.1 matched 58.97% and V4.2 matched 60.29% | 20,262 reference notes in 31 development pieces with tuning and boundaries supplied, using the same corrected octave conventions |
| [Compare timing](https://yingyaoyu.github.io/jianzipu/#generation/results/timing) | The mean absolute gap in pattern frequencies fell from 11.90 to 8.07 percentage points | Independent notes versus whole gestures with reference pitches and groupings in sevenfold cross-validation on 28 works |

The player preserves earlier predictions for inspection. The research figures use separate inputs and cannot be multiplied to estimate performance on a new score.

## [Rhythm lab](https://yingyaoyu.github.io/jianzipu/#generation/demo)

Choose one of ten works and listen to a bar, a gesture or the whole piece. The new player draws durations in your browser from compact, precomputed distributions. Only the selected work loads. The pitch sequence is fixed. Review the [ablation results](https://yingyaoyu.github.io/jianzipu/#generation/results) to distinguish what the BiLSTM learns from what the training library provides. The earlier player and the V3 experiment have separate model and data versions.

## Materials

- Yingkai Liu, [JZ-TWG v1](https://doi.org/10.17632/d6wf3ndx9s.1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selected historical pages with annotated regions, cropped examples and revised labels.
- Music research based on [Guqin-Dataset](https://github.com/lukewys/Guqin-Dataset) and paired editions of Guqin Kaoji Quji. The modern books, original MusicXML, model weights and training code are excluded.
- Guqin recordings by RafaelCaro and xserra, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [recording credits](Credits.txt) and [sample notes](samples.csv) for adaptations.
- The decorative landscape was generated with AI. The diagrams and data views are rendered by the website.

