# 分模块换画风

[实验装置 lab](lab.md) 是独立的检索与归档模块，使用 `--lab` 和 `--textbook`。没有绘图样式，不参与下列七套图稿的重建。

先运行 `scripts/neo --modules` 选源稿。按编号提取的是已确认的成图，换风格时用 `--build` 另建一份。新画法通过核对后再更新对应模块和成图。

| 源稿 | 范围 | 本次副本的 style.json |
|---|---|---|
| organic | ORG，RX001–006、008，RX009，RX010 | structure、route、mechanism、zh20 分开控制，atlas 只管图册 |
| crystal | XT001–004 立方晶胞 | palette、gray、frame、rod |
| spatial | 早期 EC、MD、XT、NT 和分数坐标导入 | inks、color、gray、legendScale |
| xt008 | XT008 题图范围和补全配体的旋转版 | split、outerWidth、innerWidth、legendScale |
| training | XT010–016 晶胞七题 | reflection、reflections、inks、rodWidthScale、lines |
| zhejiang | XT009、NT001 浙江真题 | reflection、reflections、inks、paper、sites |
| orbital | 教材 EC、HY、VS 和 MD | orbital、hybrid、molecular 三组独立参数 |

## 试换一个样式

以下两次构建使用相同的题图。只改变教材电子云里的橙色箭头，保留杂化图的箭头和分子模型。目录名用未创建的名称。

~~~sh
S="$HOME/.codex/skills/chem-draw-neo"
"$S/scripts/neo" --build orbital -o 教材原样
printf '%s\n' '{"orbital":{"arrowColor":"#117d72"}}' > 箭头试样.json
"$S/scripts/neo" --build orbital --style 箭头试样.json -o 教材试样
~~~

对照两份 `成图/电子云查图.html`。需要手动调图时，修改 `教材试样/orbital/style.json` 后执行 `node 教材试样/orbital/build.cjs 教材二稿`。只要可编辑副本时使用 `--work`，它同样接受 `--style`。两条命令都复制所需的共用文件，不依赖原仓库路径。仅在副本内运行绘图脚本。

- 调普通合成路线箭头粗细用 `{"route":{"arrowWeight":0.58}}`。改镇海卷范例用 `{"zh20":{"arrowWeight":0.46}}`。换字号、键长后要重新检查字面边缘、键端和留空。
- 晶胞试柔光用 `{"reflection":"soft"}`。七题与浙江真题独立生效，默认仍为镜面 gloss。单题的编号-style.json 还记录粒子分类、图例和尺寸，需与对应模型一起保存。
- 覆盖文件只列改动项。对象逐层合并，数组按原长度完整给出。颜色是否带 # 以副本中对应字段为准。结构、配位、相机、题目条件和编号留在源稿中。
- `--build` 统一输出可编辑源稿和 `成图/` 下的 SVG、离线查图页。有机模块还生成 PDF、PNG。其他模块需要排印时按各自参考页执行。查询与复制使用 Python 3，六套 JS 源稿重建需要 Node.js，有机重建依赖见[有机图版规则](organic.md)。

## 将确认的画风设为默认

[模块清单](../modules/registry.json)指定每套源稿的目录、共用代码、样式与图册位置。`core/` 保存通用绘图、投影、样式合并及查图逻辑，`modules/` 保存各自的结构数据、参考原图和排版代码，`styles/` 保存默认参数，`assets/` 保存发布成图和索引。

1. 只修改目标模块的样式文件。例如把七题的覆盖项合并到 [training.json](../styles/training.json)，保留 [pen.json](../styles/pen.json) 的共用值。教材图先读 cloud.json，再给 orbital、hybrid、molecular 各自一份默认参数。要更换整套配置，可新增同结构的 JSON，再切换清单中的样式文件。例如在 styles 下新增 molecular-v2.json 后，只把清单中 orbital 的 profiles.molecular 改为 molecular-v2。组名和图号保持不变。
2. 要改变轮廓、遮挡算法或布局时，调整目标模块的绘图函数。共用绘图代码有多处调用，新增不同画法时给目标模块单独选择，保持其他模块的默认值。
3. 先重建到新目录。按原始题图、实际版心和高倍率检查，保持编号、化学内容与重号旧稿。确认后同步目标图册的 SVG、网页、索引及已有 PDF、PNG。静态提取不会自动套用试样。
4. 在仓库根目录运行 `python3 tests/test_modules.py` 和 `python3 scripts/check_catalog.py`。前者核对默认重建与跨模块隔离，后者逐号提取并检查链接和教材图版。升级风格前保留上一版提交，便于逐模块回退。
