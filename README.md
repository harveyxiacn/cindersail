# 炽帆 Cindersail

机甲靠帆散热，热量越高打得越狠，过了头就会停机。同一场战斗，随时能在**即时、回合、自动**三种打法之间切换，战局不停也不重来。

原创机甲网页游戏，three.js 渲染，没有构建步骤，没有运行时依赖。

![完美突击封面](docs/img/cover.jpg)

## 有什么

- **三种打法随时切换**：亲驾（即时操作）、定格（时间停住，先看预测再下令）、放映（按你写的战术卡自动打，可以快进或直接看结果）。
- **八卷 48 关原创剧情**：三方混战、舰队战、对付悬在天上的星工兵器、守护战、头目战、首领战。
- **64 台机体、18 位驾驶者**，随意搭配：24 台原创帆机、**完美突击**与**扎古**，以及按公开拼装说明书分件结构程序化重建的 38 台 **SEED／SEED Destiny** 机体。新机体初始解锁，旧存档也会自动补齐。机库内可模拟试驾，未解锁的机体和驾驶者也能用。
- **模型检视**可旋转、缩放、展帆、拆装并导出 GLB。灯芯、霜轭、测天和守夜有专用的精细模型；完美突击、扎古与 38 台 SEED 系机体按公开说明书分件顺序装配：内构骨架、头、胸、腰、裙甲、肩甲、四肢、背包飞翼和武器都是独立分件，共用 `public/src/render/parts/` 零件库，左右对称肢体直接复用同一份几何。机库检视给装甲和关节按色相分配金属度与粗糙度：白漆、珠光、金属金与枪钢各自呈现不同的摄影棚反射和高光。全部机体仍由代码实时生成，没有模型或贴图文件；首页封面就是模型检视中渲染的完美突击。
- **三种限时演练**，可单机或带队练习清场、拆舰和首领战。结算时能比较同场试驾的本机秒伤。
- **世界首领**：八位首领轮流值守，最多八人一队，全服共享进度。三种打法可以同场，人不够由投影补位，中途也能加入。
- **掉落、强化、校准、图纸打造**，五家工坊套装，八件首领构件。结算页可看编队战报、直接穿戴掉落，船坞可预览套装变化。
- **离线放映**：关掉网页也会继续攒战录、流明和材料，最多 24 小时。
- 战斗由服务器用同一份内核重跑一遍再发奖励，改客户端没有用。

| 定格 | 放映 |
|---|---|
| ![定格](docs/img/macro.jpg) | ![首领](docs/img/boss.jpg) |

## 跑起来

需要 Node 22.13 或更新的版本，不用安装任何包。

```bash
npm start              # http://127.0.0.1:4860
CINDER_TEST=1 npm start # 打开测试工具，可以直接给自己加材料、解锁关卡
npm test               # 自动测试
```

浏览器需要支持 WebGL 2。手机横竖屏都能玩，也支持手柄。

## 检视与导出模型

在机库点选帆机，打开「模型检视」。拖动旋转，滚轮缩放，按右键或 Shift 拖动平移。触屏上用双指缩放或平移。用左右箭头换机，按 0 复位，按 Esc 回机库。

拖动「展帆」「分解」后，点「导出 GLB」即可保存当前姿态。文件包含带转轴的刚性部件层级、材质、展帆和装配动画，可直接导入 Blender。机库灯光、阴影和后期效果只在游戏中渲染。

完美突击、扎古与 38 台 SEED 机体还带「组装回放」和「动作演示」：前者按内构腰腹 → 胸甲 → 头部 → 肩甲手臂 → 双腿 → 背包飞翼 → 追加装甲 → 盾牌 → 武器的说明书顺序逐件装回；后者循环播放待机、步行、主炮、重炮、近战三连、机体技、冲刺、展帆散热、受击反冲与过热，并在近战时切换手持刀剑与背部挂载。

在项目目录运行以下命令可批量导出默认姿态。省略机体 ID 时导出全部 64 台。

```bash
node tools/models.mjs tests/out/models
node tools/models.mjs tests/out/models dengxin shuange cetian shouye
```

## 操作

| 动作 | 键鼠 | 动作 | 键鼠 |
|---|---|---|---|
| 移动 | `WASD` | 展帆散热 | 按住 `R` |
| 主炮 | 左键 | 机体技 | `E` |
| 重炮 | 右键 | 升、降 | `空格`、`Z` |
| 近战 | `F` | 换目标、换部位 | `Q`、滚轮 |
| 冲刺 | `Shift` | 换机体 | `1` `2` `3` |
| 即时 ⇄ 回合 | `Tab` | 自动 | `T` |

## 文档

- [详细设计](docs/design.md)：世界、战斗规则、成长、世界首领、画面
- [技术实现](docs/architecture.md)：确定性内核、服务器复算、锁步联机、渲染
- [数据表](docs/data.md)：全部机体、敌人、关卡、构件，由脚本从代码生成

## 第三方内容

- [three.js](https://threejs.org/) 0.188，MIT 许可，见 `public/vendor/three/LICENSE`
- 标题字体由 Noto Serif SC 裁切改名，数字字体由 Barlow Condensed 裁切改名，SIL OFL 1.1 许可，见 `public/fonts/`
- SEED／SEED Destiny 机体的造型依据公开拼装说明书的分件结构自行程序化重建，仓库不包含说明书图片、PDF 或商标素材

## In English

Cindersail is an original mecha browser game. Your machine's sails are its radiators: the hotter you run, the harder you hit, until you overheat. Any battle can be switched between real-time, turn-based and automatic play at any moment without restarting. It has a 48-stage story, crafting, offline progress, and shared world bosses for up to eight players using lockstep networking. No build step and no runtime dependencies: run `npm start` with Node 22.13 or newer. The game text is in Chinese.
