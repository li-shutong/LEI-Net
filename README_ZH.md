<div align="center">

<h1>A Label-Efficient Model for&nbsp;Automatically Extracting Electron Density Profile from&nbsp;Ionograms</h1>

<p>Shuchang&nbsp;Zhang,&nbsp;Ting&nbsp;Yan, Xinmiao&nbsp;Zhang,&nbsp;Chunhua&nbsp;Jiang,<br> Tongxin&nbsp;Liu,&nbsp;Rui&nbsp;Gao, Guobin&nbsp;Yang,&nbsp;Wei&nbsp;Xu,&nbsp;Jing&nbsp;Liu</p>

<p><a href="README.md">English</a> · <strong>简体中文</strong></p>

<p>
  <a href="https://li-shutong.github.io/LEI-Net/zh.html"><img src="docs/project-zh.svg" height="33" alt="项目主页"></a>
  <a href="https://li-shutong.github.io/LEI-Net/film/Ionogram-Profile-zh.mp4"><img src="docs/video.svg" height="33" alt="打开 MP4"></a>
  <a href="https://doi.org/10.5281/zenodo.23238318"><img src="docs/zenodo.svg" height="33" alt="Zenodo"></a>
  <a href="https://github.com/li-shutong/LEI-Net/releases/tag/v1.0.0"><img src="docs/weights-zh.svg" height="33" alt="模型权重"></a>
  <a href="#仓库代码"><img src="docs/code-zh.svg" height="33" alt="代码"></a>
  <a href="#复现指南"><img src="docs/guide-zh.svg" height="33" alt="复现指南"></a>
</p>

<a href="https://li-shutong.github.io/LEI-Net/zh.html?play=1#film"><img src="docs/film-zh.webp" width="100%" alt="播放 87 秒的中文字幕短片"></a>

<p>同样使用普洱站的 50 张标注图，合成预训练使剖面 RMSE 降低了 <strong>76.8%</strong>。<br>直接训练&nbsp;<strong>7.1725&nbsp;MHz</strong> →&nbsp;预训练后微调&nbsp;<strong>1.6611&nbsp;MHz</strong></p>

</div>

## 方法

电离图记录了不同频率的无线电回波及其虚高。本研究用物理模型生成带标签的训练样本，只需人工判读少量实测电离图，即可反演电子密度随高度的变化。

1. <strong>物理模拟。</strong>用 IRI-2020 生成电子密度剖面，通过射线追踪得到对应的理论电离图。
2. <strong>图像转换。</strong>用无需配对的理论图和无标注实测图训练 CycleGAN。转换后的合成图沿用原始模拟剖面作为标签。
3. <strong>剖面反演。</strong>先用合成图与模拟剖面预训练反演网络，再用目标台站少量经人工判读的电离图微调。

<div align="center">

<a href="https://li-shutong.github.io/LEI-Net/zh.html#examples"><img src="docs/profiles-zh.webp" width="100%" alt="理论与合成电离图对照，及普洱站 2024 年逐月反演剖面"></a>

<em>普洱站，2024 年，北京时间。蓝线为微调后，红线为微调前，绿色虚线为参考剖面。</em>

<p><a href="https://li-shutong.github.io/LEI-Net/zh.html#examples">逐月查看</a> · <a href="docs/fig_edp_cases.jpg">查看 12 个剖面</a> · <a href="docs/fig_translation.png">查看合成图对比</a></p>

</div>

<details>
<summary>查看完整方法流程图</summary>

<p align="center"><a href="docs/fig_pipeline.jpg"><img src="docs/fig_pipeline.jpg" width="100%" alt="从 IRI-2020 模拟剖面到实测电离图反演的完整流程"></a></p>

[与全监督训练的对比图](docs/fig_supervision_vs_proposed.jpg)

</details>

<details>
<summary>查看 CycleGAN 在不同训练轮次的输出</summary>

<p align="center"><a href="docs/fig_translation.png"><img src="docs/fig_translation.png" width="100%" alt="三组理论图在第 10、60、90 和 140 轮的生成结果与循环重建图"></a></p>

页首展示第 90 轮的合成示例。根据实测电离图上的反演表现，后续实验采用第 70 轮生成的图像。

</details>

## 需要多少张标注电离图？

同样使用普洱站的 500 张标注电离图，直接训练的剖面 RMSE 为 3.2039 MHz，预训练后微调为 1.2228 MHz，<strong>降低了 61.8%</strong>。

| 标注图数 | 直接训练 RMSE (MHz) | 预训练模型 RMSE (MHz) | 预训练模型 R² |
| :--- | ---: | ---: | ---: |
| 0 | — | <strong>2.0386</strong> | 0.8066 |
| 50 | 7.1725 | <strong>1.6611</strong> | 0.8754 |
| 100 | 9.8063 | <strong>1.6079</strong> | 0.8846 |
| 300 | 6.0267 | <strong>1.2594</strong> | 0.9232 |
| 500 | 3.2039 | <strong>1.2228</strong> | 0.9291 |

剖面误差以等离子体频率（fNe）计算。标注图数为 0 时，仅使用合成样本预训练。

### 三站验证

在独立的三站实验中，采用各站 2024 年全年观测数据，每站使用 500 张标注电离图微调 20 轮。

| 台站 | foF2 RMSE (MHz) | hmF2 RMSE (km) | fNe R² |
| :--- | ---: | ---: | ---: |
| 普洱 | 0.3822 | 13.5646 | <strong>0.9364</strong> |
| 道孚 | 0.4394 | 13.4690 | <strong>0.9278</strong> |
| 张掖 | 0.4291 | 13.2951 | <strong>0.9492</strong> |

foF2 表示 F2 层临界频率，hmF2 表示 F2 层电子密度峰值高度。[台站分布图](docs/fig_stations.jpg)

## 复现指南

### 复现 12 个电子密度剖面

1. 从 [Zenodo](https://doi.org/10.5281/zenodo.23238318) 下载 `model.py`、`detect.py` 和 `Imgs.zip`。保留原目录结构解压，内含普洱站 2024 年每月一张实测电离图和对应的参考剖面。
2. 从 [GitHub Release v1.0.0](https://github.com/li-shutong/LEI-Net/releases/tag/v1.0.0) 下载 `model_before_adap.pth` 和 `model_after_adap.pth` 两份权重，每份约 1 GB。
3. 核对 `detect.py` 中的图像和权重路径，在该脚本所在目录运行下方命令。

```bash
python detect.py
```

这 12 个示例用于复现逐月剖面对比图。完整训练集与评估集另需准备。

### 仓库代码

[`gan/`](gan) 用于电离图风格转换，[`fne/`](fne) 用于 foF2 回归。反演完整剖面请使用 Zenodo 中的 `detect.py`，评估 foF2 请使用 `fne/test.py`。

<details>
<summary>配置环境，用自己的数据训练和评估</summary>

<strong>环境准备。</strong>克隆[代码仓库](https://github.com/li-shutong/LEI-Net)，在仓库根目录打开 Bash。请根据硬件选择兼容的 [PyTorch](https://pytorch.org/get-started/locally/) 和 torchvision 版本。

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r gan/requirements.txt -r fne/requirements.txt
```

<strong>生成合成电离图。</strong>将理论电离图以 JPG 格式放入 `gan/data/trainA/`，将无标注实测图放入 `gan/data/trainB/`。模拟标签单独存放。[CycleGAN 使用说明](gan/README.md)

```bash
cd gan
python train.py --no-monitor --epochs 70
python inference.py --direction ab --epoch 70 \
  --input data/trainA --output results/fake_B_epoch_070
```

<strong>预训练 foF2 模型。</strong>将 `/path/to/synthetic_json` 换成模拟标签目录。每张 `.jpg` 需配同名 `.json`，其中 `主要电离层参数.foF2` 为数值。请用数据副本操作，划分脚本会直接删除文件名中的 `fake_` 前缀。

```bash
cd ../fne
python split_dataset.py --source_dir ../gan/results/fake_B_epoch_070 \
  --json_dir /path/to/synthetic_json \
  --train_ratio 0.7 --val_ratio 0.2 --test_ratio 0.1 --seed 42
python train_model_attn.py --train_dir train --val_dir val
cp best_ionosphere_model.pth pretrained_fof2.pth
```

<strong>微调与评估。</strong>在 `fne/` 下的 `real_train`、`real_val` 和 `real_test` 中放置互不重叠的实测图与同名 JSON 标签。微调会重新写入 `best_ionosphere_model.pth`，测试报告保存在 `test_results/`。

```bash
python adap.py --train_dir real_train --val_dir real_val \
  --weight_path pretrained_fof2.pth --epochs 20
python test.py --test_dir real_test --model_path best_ionosphere_model.pth
```

</details>

## 引用

使用代码和示例数据时，请引用 Zenodo 记录 [10.5281/zenodo.23238318](https://doi.org/10.5281/zenodo.23238318)。

[查看 BibTeX](docs/zenodo.bib) · [下载 Zenodo 引用文件（.bib）](https://li-shutong.github.io/LEI-Net/docs/zenodo.bib)
