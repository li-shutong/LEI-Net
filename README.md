<div align="center">

<h1>LEI-Net: A Label-Efficient Model for Automatically<br> Extracting Electron Density Profile from Ionograms</h1>

Pretrain on synthetic ionograms, then fine-tune with a small set of labeled observations.

<p><strong>English</strong> · <a href="README_ZH.md">简体中文</a></p>

<p>
  <a href="https://li-shutong.github.io/LEI-Net/"><img src="docs/project.svg" height="34" alt="Project page"></a>
  <a href="https://doi.org/10.5281/zenodo.23238318"><img src="docs/zenodo.svg" height="34" alt="Zenodo"></a>
  <a href="https://github.com/li-shutong/LEI-Net/releases/tag/v1.0.0"><img src="docs/weights.svg" height="34" alt="Weights"></a>
  <a href="#repository-code"><img src="docs/code.svg" height="34" alt="Code"></a>
  <a href="#reproduction"><img src="docs/guide.svg" height="34" alt="Reproduce"></a>
</p>

<a href="https://li-shutong.github.io/LEI-Net/"><img src="docs/profiles.webp" width="100%" alt="Synthetic training pairs and monthly electron density profiles from Puer in 2024"></a>

<em>Puer, 2024 (UTC+8). Blue shows the fine-tuned model, red the pretrained model and dashed green the reference.</em>

<p><a href="https://li-shutong.github.io/LEI-Net/">Browse by month</a> · <a href="docs/fig_edp_cases.jpg">All 12 profiles</a> · <a href="docs/fig_translation.png">Image translation</a></p>

</div>

## Method

An ionogram records how radio echoes vary with frequency and virtual height. LEI-Net uses a physical model to generate training labels, so only a small set of real ionograms needs manual interpretation.

1. **Simulate.** Generate electron density profiles with IRI-2020 and use ray tracing to compute the corresponding ionograms.
2. **Translate.** Train CycleGAN on theoretical ionograms and unpaired, unlabeled observations. Pair each translated image with its original simulated profile.
3. **Retrieve.** Pretrain the inversion network on these pairs, then fine-tune it with a small number of manually scaled ionograms from the target station.

<details>
<summary>View the full workflow</summary>

<p align="center"><a href="docs/fig_pipeline.jpg"><img src="docs/fig_pipeline.jpg" width="100%" alt="From IRI-2020 profiles to a trained inversion network"></a></p>

[Comparison with supervised training](docs/fig_supervision_vs_proposed.jpg)

</details>

<details>
<summary>Compare CycleGAN outputs across training epochs</summary>

<p align="center"><a href="docs/fig_translation.png"><img src="docs/fig_translation.png" width="100%" alt="Three examples at epochs 10, 60, 90 and 140 with cycle reconstructions"></a></p>

The examples at the top show epoch 90. The inversion experiments used epoch 70, selected for its performance on real ionograms.

</details>

## How many labeled ionograms are needed?

With 500 labeled ionograms at Puer, LEI-Net achieved a profile RMSE of 1.2228 MHz. Direct training on the same labeled set yielded 3.2039 MHz, giving LEI-Net a **61.8% lower RMSE**.

| Labeled images | Direct RMSE (MHz) | LEI-Net RMSE (MHz) | LEI-Net R² |
| :--- | ---: | ---: | ---: |
| 0 | — | **2.0386** | 0.8066 |
| 50 | 7.1725 | **1.6611** | 0.8754 |
| 100 | 9.8063 | **1.6079** | 0.8846 |
| 300 | 6.0267 | **1.2594** | 0.9232 |
| 500 | 3.2039 | **1.2228** | 0.9291 |

The profile metrics use plasma frequency (fNe). The zero-label row uses synthetic pretraining alone, without fine-tuning on labeled observations.

### Evaluation at three stations

A separate experiment used 2024 observations from three stations. At each station, the model was fine-tuned for 20 epochs on 500 labeled ionograms.

| Station | foF2 RMSE (MHz) | hmF2 RMSE (km) | fNe R² |
| :--- | ---: | ---: | ---: |
| Puer | 0.3822 | 13.5646 | **0.9364** |
| Daofu | 0.4394 | 13.4690 | **0.9278** |
| Zhangye | 0.4291 | 13.2951 | **0.9492** |

foF2 is the F2-layer critical frequency. hmF2 is the height of the F2-layer density peak. [Station map](docs/fig_stations.jpg)

## Reproduction

### Reproduce the 12 electron density profiles

1. Download `model.py`, `detect.py` and `Imgs.zip` from [Zenodo](https://doi.org/10.5281/zenodo.23238318). Extract the archive, keeping its directory structure. It contains one Puer ionogram and its reference profile for each month of 2024.
2. Download `model_before_adap.pth` and `model_after_adap.pth` from [GitHub Release v1.0.0](https://github.com/li-shutong/LEI-Net/releases/tag/v1.0.0).
3. Check the image and checkpoint paths in `detect.py`, then run the following command from its directory.

```bash
python detect.py
```

These 12 examples illustrate the monthly comparisons. The full training and evaluation sets are separate.

### Repository code

[`gan/`](gan) trains the CycleGAN image translator. [`fne/`](fne) trains and evaluates the foF2 regressor. Use `detect.py` from Zenodo for full profiles and `fne/test.py` for foF2.

<details>
<summary>Set up the environment and train on your own data</summary>

**Environment.** The commands below use Bash. Choose [PyTorch](https://pytorch.org/get-started/locally/) and torchvision builds compatible with your hardware.

```bash
git clone https://github.com/li-shutong/LEI-Net.git
cd LEI-Net
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r gan/requirements.txt -r fne/requirements.txt
```

**Generate synthetic ionograms.** Place theoretical JPG files in `gan/data/trainA/` and unlabeled real observations in `gan/data/trainB/`. Keep the corresponding synthetic labels in a separate directory. [CycleGAN instructions](gan/README.md)

```bash
cd gan
python train.py --no-monitor --epochs 70
python inference.py --direction ab --epoch 70 \
  --input data/trainA --output results/fake_B_epoch_070
```

**Pretrain the foF2 model.** Replace `/path/to/synthetic_json` with your label directory. Each `.jpg` needs a matching `.json` with a numeric `主要电离层参数.foF2` field. Use a fresh working copy, as the splitter removes `fake_` filename prefixes in place.

```bash
cd ../fne
python split_dataset.py --source_dir ../gan/results/fake_B_epoch_070 \
  --json_dir /path/to/synthetic_json \
  --train_ratio 0.7 --val_ratio 0.2 --test_ratio 0.1 --seed 42
python train_model_attn.py --train_dir train --val_dir val
cp best_ionosphere_model.pth pretrained_fof2.pth
```

**Fine-tune and evaluate.** Prepare disjoint labeled image and JSON pairs in `real_train`, `real_val` and `real_test` under `fne/`. Fine-tuning writes a new `best_ionosphere_model.pth`. Test reports appear in `test_results/`.

```bash
python adap.py --train_dir real_train --val_dir real_val \
  --weight_path pretrained_fof2.pth --epochs 20
python test.py --test_dir real_test --model_path best_ionosphere_model.pth
```

</details>

## Citation

For the code and example data, cite the Zenodo record [10.5281/zenodo.23238318](https://doi.org/10.5281/zenodo.23238318).

<details>
<summary>BibTeX · Zenodo</summary>

```bibtex
@dataset{label_efficient_ionogram_edp,
  title     = {Code and data for 'A Label-Efficient Model for Automatically Extracting Electron Density Profile from Ionograms' ({LEI-Net})},
  author    = {Zhang, Shuchang},
  publisher = {Zenodo},
  year      = {2026},
  doi       = {10.5281/zenodo.23238318},
  url       = {https://zenodo.org/records/23238318}
}
```

</details>
