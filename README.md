# Jianzipu Studio

[Open the interactive project](https://yingyaoyu.github.io/jianzipu/) · [Listen to Guqin Yin](https://yingyaoyu.github.io/jianzipu/#results/0/0) · [Explore historical scans](https://yingyaoyu.github.io/jianzipu/#segmentation/results)

An interactive study of Chinese guqin tablature by Yingyao Yu. Follow the four stages from page segmentation through gesture recognition, pitch and timing inference to sample-based rendering.

This repository hosts the portfolio website. It includes selected historical pages, experimental predictions and 36 playable visualizations. The player displays typeset transcriptions. The Guqin Yin case study follows a manual reading. The other 35 previews use corrected reference pitches by default. The optional rule estimates are experimental. The linked research pages give the evaluation protocol and denominators.

## [Rhythm lab](https://yingyaoyu.github.io/jianzipu/#generation/demo)

Choose one of ten works and listen to a bar, a gesture or the whole piece. The new player draws durations in your browser from compact, precomputed distributions. Only the selected work loads. The pitch sequence is fixed. Review the [ablation results](https://yingyaoyu.github.io/jianzipu/#generation/results) to distinguish what the BiLSTM learns from what the training library provides. The earlier player and the V3 experiment have separate model and data versions.

## Materials

- Yingkai Liu, [JZ-TWG v1](https://doi.org/10.17632/d6wf3ndx9s.1), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selected historical pages with annotated regions, cropped examples and revised labels.
- Music research based on [Guqin-Dataset](https://github.com/lukewys/Guqin-Dataset) and paired editions of Guqin Kaoji Quji. The modern books, original MusicXML, model weights and training code are excluded.
- Guqin recordings by RafaelCaro and xserra, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [recording credits](Credits.txt) and [sample notes](samples.csv) for adaptations.
- The decorative landscape was generated with AI. The diagrams and data views are rendered by the website.

