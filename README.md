# 炽帆 Cindersail

机甲靠帆散热，热量越高打得越狠，过了头就会停机。同一场战斗，随时能在**即时、回合、自动**三种打法之间切换，战局不停也不重来。

原创机甲网页游戏，three.js 渲染，没有构建步骤，没有运行时依赖。

![战斗](docs/img/battle.jpg)

## 有什么

- **三种打法随时切换**：亲驾（即时操作）、定格（时间停住，先看预测再下令）、放映（按你写的战术卡自动打，可以快进或直接看结果）。
- **八卷 48 关原创剧情**：三方混战、舰队战、对付悬在天上的星工兵器、守护战、头目战、首领战。
- **24 台帆机、18 位驾驶者**，随意搭配。
- **世界首领**：八位首领轮流值守，最多八人一队，全服共享进度。三种打法可以同场，人不够由投影补位，中途也能加入。
- **掉落、强化、校准、图纸打造**，五家工坊套装，八件首领构件。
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

## In English

Cindersail is an original mecha browser game. Your machine's sails are its radiators: the hotter you run, the harder you hit, until you overheat. Any battle can be switched between real-time, turn-based and automatic play at any moment without restarting. It has a 48-stage story, crafting, offline progress, and shared world bosses for up to eight players using lockstep networking. No build step and no runtime dependencies: run `npm start` with Node 22.13 or newer. The game text is in Chinese.
