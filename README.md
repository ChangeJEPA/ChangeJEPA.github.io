# ChangeJEPA

[Project page](https://changejepa.github.io/) · [Paper](https://arxiv.org/abs/2612.32781) · [Research code](https://github.com/1e12Leon/ChangeJEPA) · [Pretrained models](https://huggingface.co/1e12Leon/ChangeJEPA)

This repository hosts the project page for *ChangeJEPA: Learning and Planning in the Space of Changes*. GitHub Pages serves the root of the `main` branch. No build step is required.

## Preview locally

Run the following command in this directory and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Videos

- [Method overview](assets/video/changejepa.mp4) runs for 68 seconds and includes English narration. [English captions](assets/video/changejepa.vtt) are available in the player.
- [Motion demo](assets/video/motion.mp4) shows TwoRoom, PushT, Reacher, and Cube in six-second segments. The [mobile cut](assets/video/motion-mobile.mp4) stacks the same observations and predictions vertically.

## Interactive experiments

| Section | What to explore | Paper reference |
| --- | --- | --- |
| [Ablations](https://changejepa.github.io/#ablation) | Compare prediction targets and model components by task. | Tables 8 and 11 |
| [Efficiency](https://changejepa.github.io/#efficiency) | Select a training fraction to inspect the means and standard deviations. | Tables 3, 13 and 15 |
| [Action order](https://changejepa.github.io/#counterfactual) | Switch goals in two PushT examples with the same joint predictor. | Figure 8 and Tables 5 and 16 |
| [Generalization](https://changejepa.github.io/#generalization) | Inspect examples and success rates under visual perturbations. | Figures 9 and 10 and Table 17 |
| [Occlusion](https://changejepa.github.io/#interpretability) | Step through five intervals of recorded motion and compare sensitivity maps. | Figures 13 and 14 and Table 20 |

The main comparison quotes published baselines. The interactive comparisons use our LeWM reproduction. The plots read the reported measurements from [results.js](results.js). Each pair stores the mean and standard deviation. The examples in [assets/experiments](assets/experiments) show recorded observations and outcomes. The page runs entirely in the browser.

## Fonts

The locally hosted Inter and Source Serif 4 fonts are distributed under the SIL Open Font License. See [Inter](assets/fonts/Inter-OFL.txt) and [Source Serif 4](assets/fonts/SourceSerif-OFL.txt) for details.
