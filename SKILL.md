---
name: chem-draw-neo
description: 按钱塘化韵新版图稿风格绘制中学化学试卷的有机结构式、整题合成路线、反应机理、电子云、轨道重叠、杂化轨道、VSEPR、分子模型、原卷黑白、彩色与普通灰度晶胞、配位链、氢键网络和表面吸附图。支持镇海卷范例、按已知物质与晶体数据重建晶胞、分数坐标导入、晶胞旋转及 ORG、RX、EC、MD、HY、VS、XT、NT 编号检索。支持中学实验装置图的教材优先检索、题意比对、实拍与简图区分、正误判断题分类归档和按题位查询。可为生图 Agent 整理实验样例画布，提供楷体与 Times New Roman 混排标注、装置、电化学、反应曲线和谱图风格参考。
---

# 化学绘图 Neo

教师离线取图时直接打开[点这里开始](点这里开始.html)。完整解压后保留目录结构，无需安装字体或运行脚本。

以题稿确定化学信息和留空，以用户认可的范例确定画风。题目给出的待判断结构、未知试剂、反应方向、立体标记和图例要保留。风格参照不提供答案。遇到模糊的关键连接，查同卷清晰稿，仍无法核实时明确标出疑点。

- “画图”“重绘”默认只交付按题号命名的独立图和可编辑源稿。整卷是取图范围，只有用户明确要求排卷、回填或替换卷内图片时才编辑试卷或生成整卷版。
- 扫描整卷时逐页核对题干、选项、“已知”和行内公式，已给的化学方程式、离子方程式、电极反应式、热化学方程式也要单独出图。保留反应条件、等号或可逆符号、物态、电荷、焓变、原有错误和待判内容。模糊处在图外注明，推读稿与卷面稿分开。要求考生书写的式子留空。用户指定局部范围时按指定范围处理。
- 制作或调用实验样例合集时，见[实验样例画布](assets/lab-canvas/实验样例画布.svg)、[使用说明](references/lab.md)和[全图预览](assets/lab-canvas/预览.png)。新排中文用方正楷体，英文和数字用 Times New Roman。按题型选取参考图，01–03 使用新版小号标注，04–22 保留原图字样和字号。本流程由技能提供样例，生图 Agent 负责绘制目标图。
- 实验装置图的中文用方正楷体，英文和数字用 Times New Roman。混合标注分段设字体。只要求换中文字体时保留原有西文和数字。详见[实验装置标注](references/lab.md)。
- 实验装置、仪器、手势与正误判断题先查[教材图源](assets/lab/装置查图.html)和[分类归档](assets/lab/archive/教材优先复核.html)，按[实验装置选图规则](references/lab.md)处理。**题意和判断依据高度一致时优先用教材简图。教材实拍和含实拍的合成图仅供参考，不能直接上卷。** 题设故意画错、缺件、留空及未给出的信息必须保留。仅要求查图、分类、归档时不画图，不把待改底图当成定稿。
- 试换画风、替换模块或重建时，先看[分模块换画风](references/modules.md)。用 `--build` 加 `--style` 在独立副本中试画。默认保留其他模块的风格、已有编号与定稿。
- 有机结构、合成及机理见[有机图版规则](references/organic.md)。普通三行有机大题优先参考 **RX010 镇海卷第 20 题**，结构图查 [ORG / RX 图册](assets/organic/有机化学编号图册.pdf)。
- 已知物质名称、化学式或晶体数据时，按[已知物质重建晶胞](references/known-crystal.md)查物相、核对周期配位并匹配题图。XT008 有[原图与可旋转坐标版对照](assets/xt008/XT008-配位晶胞.html)。
- 晶胞及配位网络按[三种画法](references/plates.md)出图。默认试卷用原卷黑白，课件和讲解用彩色，需要连续明暗时用普通灰度。原卷黑白和普通灰度中的深色球默认使用已定稿的 **② 镜面** 反光。用户要求优先。先看 [XT009、NT001 浙江真题](assets/zhejiang/黑白试样对照.html)，再看 [XT010–016 七题查图](assets/training-gallery/晶胞查图.html)或[编号对照册](assets/training-gallery/晶胞编号对照册.pdf)。重绘时保持题图投影，旋转核对另用坐标版。
- 立方晶胞 XT001–004 见[分数坐标与投影](references/crystal.md)。早期图册包含彩色和灰度两版。可用[离线旋转查图页](assets/cell-gallery/晶胞查图.html)选角度。
- 绘制电子云、成键、杂化轨道和 VSEPR 时，优先用[教材绘制规则](references/orbital-study.md)及[教材查图页](assets/orbital-gallery/电子云查图.html)。按编号选取[九页图册](assets/orbital-gallery/电子云编号图册.pdf)中的整图或单件。重号 EC、MD 同时保留旧版。
- 第二轮参考样张 EC、MD、XT005–009、NT 见[晶胞与电子云](references/spatial.md)和[查图与调图](assets/spatial-gallery/查图与调图.html)。陌生晶胞有明确基矢及位点时用坐标导入，深度不明时按题图保留二维投影。
- 单图检索和导出只需 Python 3。新题复制对应工作源稿，修改副本，避免直接覆盖技能库。文件夹名称可按任务更换。

~~~sh
S="$HOME/.codex/skills/chem-draw-neo"
"$S/scripts/neo"                  # 全部编号
"$S/scripts/neo" --modules        # 源稿与样式
"$S/scripts/neo" --build orbital -o 教材试画
"$S/scripts/neo" --lab            # 离线查图和分类归档入口
"$S/scripts/neo" --lab P08-01     # 查明矾结晶题位
"$S/scripts/neo" --textbook 明矾结晶
"$S/scripts/neo" 镇海
"$S/scripts/neo" RX010 -o 镇海范例
"$S/scripts/neo" EC010 -o π键
"$S/scripts/neo" HY003 -o 四面体杂化
"$S/scripts/neo" NH3
"$S/scripts/neo" --work orbital -o 电子云草稿
"$S/scripts/neo" XT002 -o 闪锌矿
"$S/scripts/neo" XT007 -o 六方样张
"$S/scripts/neo" XT015 -o 硫化亚铁双视图
"$S/scripts/neo" --work training -o 七题草稿
"$S/scripts/neo" --work zhejiang -o 真题草稿
"$S/scripts/neo" --work spatial -o 空间图草稿
~~~

交付单图时去掉素材号、图册页眉和说明，题内标号及必要图例保留。按实际版心核对 SVG、PDF 或高清预览，检查键线、遮挡、裁切、缩小后文字与图例。保留可修改源稿，注明哪些是画风样张、哪些核对过原题。没有相符模板时按已知结构新画。
