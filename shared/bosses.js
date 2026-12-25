// 八个首领。loop 里每一步是“同时开始”的一组招式；阶段按剩余血量切换。
const A = (k, o) => ({ k, c: 0, wind: 1.0, range: 999, dmg: 0.1, ...o });

export const BOSSES = {
  wumian: { n: '无眠', t: '守灯巨像', model: 'wumian', r: 9, h: 38, spd: 3.2, ai: 'boss', arm: 'plate', mat: '未冷的灯丝',
    tip: '贴地光束从高处躲；熄灯时别让热量掉到 20 以下。',
    parts: [['legL', '左前腿', 0.12, -8, 7, 6], ['legR', '右前腿', 0.12, 8, 7, 6], ['legB', '后腿', 0.12, 0, 7, -9], ['vent', '散热栅', 0.14, 0, 19, -5], ['lamp', '灯室', 0.2, 0, 32, 0]],
    lock: { lamp: 2 },
    phases: [
      { hp: 1, gap: 1.5, say: '它把熄灭的灯当成死去的塔。它只是想找到下一盏。', loop: [
        [A('sweep', { len: 95, w: 5, arc: 2.6, dur: 2.6, wind: 1.4, dmg: 0.2, c: 2, lay: 1 })],
        [A('circle', { at: 'tgt', r: 7, n: 5, gap: 0.35, wind: 1.1, dmg: 0.1 })],
        [A('circle', { at: 'self', r: 20, wind: 1.2, dmg: 0.14 }), A('shots', { n: 8, spread: 0.5, spd: 34, dmg: 0.03 })],
        [A('summon', { d: 'lamp', n: 3, wind: 1.0, max: 5 })],
        [A('ring', { r: 80, spd: 22, wind: 1.0, dmg: 0.12, lay: 1 })]] },
      { hp: 0.65, gap: 1.3, say: '灯灭了。冷，比黑先到。', enter: [A('dark', { dur: 14, wind: 0.6 })], loop: [
        [A('sweep', { len: 95, w: 5, arc: 2.8, dur: 2.2, wind: 1.2, dmg: 0.2, c: 2, lay: 1 })],
        [A('sweep', { len: 95, w: 5, arc: 2.8, dur: 2.2, wind: 1.0, dmg: 0.2, c: 2, lay: 2, rev: 1 })],
        [A('line', { len: 110, w: 4, n: 5, fan: 0.5, wind: 1.2, dmg: 0.15 })],
        [A('beamup', { len: 140, w: 12, wind: 3.0, dmg: 0.45, c: 1 })],
        [A('dark', { dur: 9, wind: 0.8 }), A('circle', { at: 'all', r: 8, wind: 1.4, dmg: 0.12 })]] },
      { hp: 0.3, gap: 0.9, say: '它朝镇子的方向迈步了。', loop: [
        [A('sweep', { len: 95, w: 5, arc: 3.0, dur: 2.0, wind: 1.1, dmg: 0.2, c: 2, lay: 1 }), A('sweep', { len: 95, w: 5, arc: 3.0, dur: 2.0, wind: 1.1, dmg: 0.2, c: 2, lay: 4, rev: 1 })],
        [A('ring', { r: 80, spd: 24, n: 3, gap: 0.8, wind: 0.9, dmg: 0.12, lay: 1 })],
        [A('circle', { at: 'all', r: 9, n: 2, gap: 0.7, wind: 1.2, dmg: 0.13 })],
        [A('beamup', { len: 140, w: 12, wind: 2.6, dmg: 0.45, c: 1 })]] }] },

  tingchao: { n: '听潮者', t: '静默旗舰', model: 'tingchao', r: 12, h: 18, spd: 5, ai: 'boss', arm: 'mirror', layer: 1, mat: '无声簧片',
    tip: '它总打全场最热的那台。让壁垒去当最热的，其他人保持低热。',
    parts: [['memL', '左听音膜', 0.14, -9, 11, 12], ['memR', '右听音膜', 0.14, 9, 11, 12], ['harp', '鱼叉炮', 0.12, 0, 8, 22], ['tower', '司令塔', 0.18, 0, 19, -6], ['engine', '轮机', 0.12, 0, 7, -26]],
    lock: { tower: 2 },
    phases: [
      { hp: 1, gap: 1.4, say: '全舰静默。先听，再开火。', loop: [
        [A('circle', { at: 'hot', r: 9, n: 3, gap: 0.6, wind: 1.3, dmg: 0.15, c: 2 })],
        [A('ring', { r: 95, spd: 26, wind: 1.1, dmg: 0.13, lay: 2 })],
        [A('shots', { n: 6, spread: 0.3, spd: 30, home: 0.035, hot: 1, dmg: 0.035 })],
        [A('line', { len: 130, w: 4, n: 3, fan: 0.4, wind: 1.1, dmg: 0.14 })]] },
      { hp: 0.66, gap: 1.2, say: '它沉下去了。别出声，也别发热。', enter: [A('submerge', { dur: 6.5 })], loop: [
        [A('circle', { at: 'hot', r: 9, n: 5, gap: 0.5, wind: 1.1, dmg: 0.15, c: 2 })],
        [A('summon', { d: 'mine', n: 5, max: 9 })],
        [A('ring', { r: 95, spd: 26, wind: 1.0, dmg: 0.13, lay: 2 }), A('ring', { r: 95, spd: 26, wind: 1.9, dmg: 0.13, lay: 1 })],
        [A('pull', { r: 90, wind: 1.6, dur: 2.0, dmg: 0.03, c: 1 })],
        [A('submerge', { dur: 5 })]] },
      { hp: 0.33, gap: 0.9, say: '钟声响了三百里。', loop: [
        [A('sweep', { len: 130, w: 6, arc: 2.4, dur: 2.4, wind: 1.2, dmg: 0.2, c: 2, lay: 3 })],
        [A('shots', { n: 10, spread: 0.5, spd: 32, home: 0.03, hot: 1, dmg: 0.035 })],
        [A('circle', { at: 'all', r: 9, n: 2, gap: 0.7, wind: 1.2, dmg: 0.13 })],
        [A('ring', { r: 95, spd: 28, n: 3, gap: 0.7, wind: 1.0, dmg: 0.12, lay: 2 })],
        [A('submerge', { dur: 4 })]] }] },

  liangan: { n: '金汤号', t: '两岸 · 其一', model: 'liangan_a', twin: 'liangan_b', r: 11, h: 18, spd: 0, ai: 'boss', arm: 'plate', layer: 1, mat: '停火条约残页',
    tip: '两艘船焊在同一条栈桥上。血量差超过 12% 时，残血的一方几乎打不动。',
    parts: [['gun', '侧舷炮列', 0.16, 0, 10, 10], ['bridge', '舰桥', 0.18, 0, 18, -6], ['link', '栈桥接头', 0.16, 0, 6, 0]],
    phases: [
      { hp: 1, gap: 2.6, say: '炉心锁在同一个频率上。要停，只能一起停。', loop: [
        [A('line', { len: 170, w: 4.5, n: 3, fan: 0.36, wind: 1.2, dmg: 0.15 })],
        [A('circle', { at: 'tgt', r: 8, n: 4, gap: 0.4, wind: 1.1, dmg: 0.11 })],
        [A('ring', { r: 110, spd: 26, wind: 1.1, dmg: 0.12, lay: 1 })]] },
      { hp: 0.5, gap: 2.0, say: '午夜之前，条约还算数。', loop: [
        [A('beamup', { len: 180, w: 10, wind: 2.8, dmg: 0.42, c: 1 })],
        [A('line', { len: 170, w: 4.5, n: 5, fan: 0.6, wind: 1.1, dmg: 0.15 })],
        [A('sweep', { len: 150, w: 5, arc: 1.8, dur: 2.2, wind: 1.2, dmg: 0.2, c: 2, lay: 1 })],
        [A('circle', { at: 'all', r: 9, n: 2, gap: 0.6, wind: 1.2, dmg: 0.13 })]] }] },
  liangan_b: { n: '赤砂号', t: '两岸 · 其二', model: 'liangan_b', half: true, r: 11, h: 18, spd: 0, ai: 'boss', arm: 'mirror', layer: 1,
    parts: [['gun', '火舌炮', 0.16, 0, 10, 10], ['bridge', '舰桥', 0.18, 0, 18, -6], ['link', '栈桥接头', 0.16, 0, 6, 0]],
    phases: [
      { hp: 1, gap: 3.0, loop: [
        [A('shots', { n: 7, salvos: 2, gap: 0.4, spread: 0.36, spd: 36, dmg: 0.03, heat: 3 })],
        [A('circle', { at: 'hot', r: 9, n: 3, gap: 0.5, wind: 1.2, dmg: 0.12, heat: 14 })],
        [A('cone', { r: 70, ang: 0.42, wind: 1.3, dmg: 0.17, c: 2 })]] },
      { hp: 0.5, gap: 2.2, loop: [
        [A('sweep', { len: 150, w: 5, arc: 1.8, dur: 2.2, wind: 1.2, dmg: 0.2, c: 2, lay: 4, rev: 1 })],
        [A('shots', { n: 9, salvos: 3, gap: 0.35, spread: 0.5, spd: 36, dmg: 0.03, heat: 3 })],
        [A('circle', { at: 'tgt', r: 8, n: 6, gap: 0.3, wind: 1.1, dmg: 0.11, heat: 10 })],
        [A('ring', { r: 110, spd: 26, n: 2, gap: 0.9, wind: 1.0, dmg: 0.12, lay: 1 })]] }] },

  heng: { n: '衡', t: '谷仓法官', model: 'heng', r: 10, h: 32, spd: 0, ai: 'boss', arm: 'plate', mat: '未封口的判词',
    tip: '每次宣判都会换一种外壳。看清它是镜面、板甲还是裸架，再决定谁来主攻。',
    parts: [['panL', '左秤盘', 0.13, -13, 17, 2], ['panR', '右秤盘', 0.13, 13, 17, 2], ['gavel', '法槌', 0.13, 6, 24, 6], ['door', '谷门', 0.14, 0, 9, 9], ['plate', '铭牌', 0.16, 0, 26, 0]],
    lock: { plate: 2 },
    phases: [
      { hp: 1, gap: 1.4, say: '本庭不关心对错，只关心够不够吃。', loop: [
        [A('verdict', { wind: 0.8 })],
        [A('half', { wind: 1.9, dmg: 0.26, c: 2 })],
        [A('circle', { at: 'tgt', r: 11, wind: 1.3, n: 2, gap: 0.8, dmg: 0.16 })],
        [A('summon', { d: 'pick', n: 3, max: 6 })],
        [A('cone', { r: 60, ang: 0.6, wind: 1.1, dmg: 0.14 })]] },
      { hp: 0.6, gap: 1.2, say: '四十一个镇，说了四十一句谎。', loop: [
        [A('verdict', { wind: 0.7 }), A('shots', { n: 9, spread: 0.7, spd: 34, dmg: 0.03 })],
        [A('half', { wind: 1.7, dmg: 0.26, c: 2 })],
        [A('half', { wind: 1.4, dmg: 0.26, c: 2, rev: 1 })],
        [A('ring', { r: 100, spd: 24, n: 2, gap: 0.8, dmg: 0.12, lay: 1 })],
        [A('beamup', { len: 160, w: 12, wind: 2.8, dmg: 0.42, c: 1 })]] },
      { hp: 0.28, gap: 0.8, say: '……互相接济，不在证据清单里。', loop: [
        [A('verdict', { wind: 0.6 }), A('circle', { at: 'all', r: 9, n: 2, gap: 0.7, wind: 1.2, dmg: 0.13 })],
        [A('half', { wind: 1.4, dmg: 0.26, c: 2 }), A('ring', { r: 100, spd: 24, wind: 2.0, dmg: 0.12, lay: 1 })],
        [A('half', { wind: 1.3, dmg: 0.26, c: 2, rev: 1 })],
        [A('line', { len: 140, w: 5, n: 6, fan: 0.8, wind: 1.1, dmg: 0.15 })]] }] },

  minglu: { n: '阵亡名录', t: '残骸集合体', model: 'minglu', r: 10, h: 30, spd: 4, ai: 'boss', arm: 'bare', mat: '磨平的名牌',
    tip: '它会叫出你方机体的残响。先清残响，否则它会把它们收回去回血。',
    parts: [['armL', '左臂', 0.13, -11, 14, 4], ['armR', '右臂', 0.13, 11, 14, 4], ['chest', '胸腔', 0.14, 0, 17, 6], ['tags', '名牌墙', 0.14, 0, 22, -4], ['core', '旧炉', 0.18, 0, 13, 0]],
    lock: { core: 2 },
    phases: [
      { hp: 1, gap: 1.4, say: '原地待命。原地待命。原地待命。', loop: [
        [A('echo', { n: 1, max: 2, wind: 1.2 })],
        [A('cone', { r: 30, ang: 1.0, wind: 1.0, dmg: 0.15 })],
        [A('line', { len: 120, w: 4, n: 2, salvos: 3, gap: 0.5, fan: 0.3, wind: 0.9, dmg: 0.13 })],
        [A('circle', { at: 'tgt', r: 8, n: 4, gap: 0.4, wind: 1.1, dmg: 0.11 })]] },
      { hp: 0.6, gap: 1.2, say: '名册在翻页，念的是还活着的人。', loop: [
        [A('echo', { n: 1, max: 2, wind: 1.2 })],
        [A('absorb', { wind: 3.0, c: 1 })],
        [A('charge', { len: 60, w: 13, wind: 1.3, dmg: 0.22, c: 2 })],
        [A('shots', { n: 12, spread: 1.0, spd: 34, salvos: 2, gap: 0.4, dmg: 0.028 })],
        [A('ring', { r: 90, spd: 24, n: 2, gap: 0.8, dmg: 0.12, lay: 1 })]] },
      { hp: 0.3, gap: 0.8, say: '第七番队，点名完毕。', loop: [
        [A('echo', { n: 1, max: 2, wind: 1.0 }), A('circle', { at: 'all', r: 8, wind: 1.3, dmg: 0.12 })],
        [A('charge', { len: 60, w: 13, salvos: 2, gap: 0.9, wind: 1.0, dmg: 0.2, c: 2 })],
        [A('beamup', { len: 150, w: 11, wind: 2.6, dmg: 0.44, c: 1 })],
        [A('absorb', { wind: 2.8, c: 1 })]] }] },

  lanjiang: { n: '拦江', t: '检疫网舰', model: 'lanjiang', r: 12, h: 20, spd: 0, ai: 'boss', arm: 'plate', layer: 1, mat: '烧断的网绳',
    tip: '网墙有缺口。来不及就冲刺穿过去，冲刺途中不受伤。',
    parts: [['netL', '左网机', 0.14, -17, 10, 6], ['netR', '右网机', 0.14, 17, 10, 6], ['winch', '绞盘', 0.14, 0, 8, 12], ['lamp', '检疫灯', 0.12, 0, 21, 2], ['bridge', '舰桥', 0.18, 0, 15, -8]],
    lock: { bridge: 2 },
    phases: [
      { hp: 1, gap: 1.5, say: '一封都不能过去。不是命令，是热病。', loop: [
        [A('netwall', { wind: 1.4, spd: 20, gapw: 24, dmg: 0.2, c: 2 })],
        [A('circle', { at: 'all', r: 9, wind: 1.2, dmg: 0.1, heat: 20, pool: 5 })],
        [A('shots', { n: 7, salvos: 2, gap: 0.4, spread: 0.5, spd: 36, dmg: 0.03 })],
        [A('sweep', { len: 140, w: 5, arc: 2.0, dur: 2.4, wind: 1.2, dmg: 0.2, c: 2, lay: 2 })]] },
      { hp: 0.6, gap: 1.2, say: '他们在念信。用灯念。', loop: [
        [A('netwall', { wind: 1.3, spd: 22, gapw: 22, n: 2, gap: 1.6, dmg: 0.2, c: 2 })],
        [A('summon', { d: 'skiff', n: 3, max: 4 })],
        [A('line', { len: 170, w: 5, n: 4, fan: 0.5, wind: 1.1, dmg: 0.15 })],
        [A('beamup', { len: 180, w: 11, wind: 2.8, dmg: 0.42, c: 1 })]] },
      { hp: 0.3, gap: 0.8, say: '……让他们念完。', loop: [
        [A('netwall', { wind: 1.2, spd: 24, gapw: 20, n: 3, gap: 1.4, dmg: 0.2, c: 2 })],
        [A('circle', { at: 'all', r: 9, n: 2, gap: 0.6, wind: 1.1, dmg: 0.1, heat: 16, pool: 4 })],
        [A('sweep', { len: 140, w: 5, arc: 2.2, dur: 2.0, wind: 1.1, dmg: 0.2, c: 2, lay: 2 }), A('shots', { n: 9, spread: 0.8, spd: 36, dmg: 0.03 })]] }] },

  weijing: { n: '未竟', t: '最后一名穹匠', model: 'weijing', r: 10, h: 34, spd: 2.4, ai: 'boss', arm: 'plate', mat: '没用上的穹砖',
    tip: '砌墙和自我修补都是橙色预兆，用重炮打断。听到“翻面”先看自己在哪一层。',
    parts: [['armA', '砌臂甲', 0.13, -11, 20, 5], ['armB', '砌臂乙', 0.13, 11, 20, 5], ['hopper', '料斗', 0.14, 0, 28, -3], ['base', '基座', 0.14, 0, 5, 7], ['heart', '图纸芯', 0.18, 0, 17, 0]],
    lock: { heart: 2 },
    phases: [
      { hp: 1, gap: 1.4, say: '缺口还在。材料还够。', loop: [
        [A('build', { n: 4, wind: 1.2 })],
        [A('circle', { at: 'tgt', r: 8, n: 4, gap: 0.45, wind: 1.1, dmg: 0.11 })],
        [A('heal', { c: 1, self: 1, amt: 0.05, wind: 2.6 })],
        [A('ring', { r: 95, spd: 24, wind: 1.0, dmg: 0.13, lay: 1 })]] },
      { hp: 0.62, gap: 1.2, say: '上下只是习惯。', enter: [A('flip', { wind: 1.8 })], loop: [
        [A('ring', { r: 95, spd: 24, wind: 1.0, dmg: 0.13, lay: 4 })],
        [A('flip', { wind: 1.8 })],
        [A('line', { len: 150, w: 4.5, n: 6, fan: 0.9, wind: 1.1, dmg: 0.14 })],
        [A('beamup', { len: 150, w: 12, wind: 2.8, dmg: 0.44, c: 1 })],
        [A('build', { n: 4, wind: 1.0 }), A('shots', { n: 8, spread: 0.6, spd: 34, dmg: 0.03 })]] },
      { hp: 0.3, gap: 0.8, say: '把你们也砌进去，就合拢了。', loop: [
        [A('heal', { c: 1, self: 1, amt: 0.06, wind: 2.4 })],
        [A('ring', { r: 95, spd: 26, n: 2, gap: 0.8, wind: 0.9, dmg: 0.13, lay: 1 }), A('ring', { r: 95, spd: 26, n: 2, gap: 0.8, wind: 1.3, dmg: 0.13, lay: 4 })],
        [A('flip', { wind: 1.5 })],
        [A('circle', { at: 'all', r: 9, n: 3, gap: 0.5, wind: 1.1, dmg: 0.12 })]] }] },

  sichen: { n: '司辰', t: '长明的调光者', model: 'sichen', r: 11, h: 40, spd: 0, ai: 'boss', arm: 'mirror', mat: '停住的一秒',
    tip: '正午耀斑没法硬扛，躲到掩体背光面。倒拨是橙色预兆，必须打断。',
    parts: [['hour', '时针', 0.13, -9, 24, 5], ['minute', '分针', 0.13, 9, 28, 5], ['ringp', '日冕环', 0.14, 0, 34, 0], ['pend', '摆锤', 0.13, 0, 9, 6], ['heart', '擒纵心', 0.18, 0, 22, 0]],
    lock: { heart: 2 },
    phases: [
      { hp: 1, gap: 1.4, say: '你每重放一次，那段光就少一点。', loop: [
        [A('dial', { n: 2, len: 110, w: 4.5, dur: 6, spd: 0.62, wind: 1.3, dmg: 0.16, lay: 3 })],
        [A('circle', { at: 'tgt', r: 8, n: 5, gap: 0.35, wind: 1.1, dmg: 0.11 })],
        [A('flare', { wind: 3.4, dmg: 0.3, heat: 40, c: 2 })],
        [A('ring', { r: 110, spd: 26, wind: 1.0, dmg: 0.12, lay: 1 })]] },
      { hp: 0.66, gap: 1.1, say: '时刻表上没有你们这一行。', loop: [
        [A('rewind', { wind: 3.0, amt: 0.08, c: 1 })],
        [A('dial', { n: 3, len: 110, w: 4.5, dur: 6, spd: -0.6, wind: 1.2, dmg: 0.16, lay: 3 })],
        [A('shots', { n: 12, spread: 1.2, spd: 34, salvos: 2, gap: 0.4, dmg: 0.028, heat: 3 })],
        [A('flare', { wind: 3.2, dmg: 0.3, heat: 40, c: 2 })],
        [A('beamup', { len: 170, w: 12, wind: 2.8, dmg: 0.44, c: 1 })]] },
      { hp: 0.33, gap: 0.8, say: '那就由你们来定，几点天黑。', loop: [
        [A('dial', { n: 4, len: 110, w: 4, dur: 6, spd: 0.55, wind: 1.1, dmg: 0.16, lay: 3 })],
        [A('ring', { r: 110, spd: 28, n: 3, gap: 0.7, wind: 0.9, dmg: 0.12, lay: 1 }), A('ring', { r: 110, spd: 28, wind: 2.4, dmg: 0.12, lay: 4 })],
        [A('flare', { wind: 3.0, dmg: 0.3, heat: 40, c: 2 })],
        [A('rewind', { wind: 2.8, amt: 0.08, c: 1 })],
        [A('circle', { at: 'all', r: 9, n: 3, gap: 0.5, wind: 1.1, dmg: 0.12 })]] }] },
};
export const RAID_IDS = ['wumian', 'tingchao', 'liangan', 'heng', 'minglu', 'lanjiang', 'weijing', 'sichen'];
