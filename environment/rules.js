/* Turf environment ABI v2. Pure deterministic rules; no platform imports. */
(() => {
  const directions = [
    { id: 'north', label: '向北移动', dx: 0, dy: -1 },
    { id: 'east', label: '向东移动', dx: 1, dy: 0 },
    { id: 'south', label: '向南移动', dx: 0, dy: 1 },
    { id: 'west', label: '向西移动', dx: -1, dy: 0 },
  ];
  const names = ['赤狐', '青隼'];
  const copy = value => JSON.parse(JSON.stringify(value));
  const finished = state => state.turn >= state.maxTurns || state.treasures.length === 0;
  const legal = state => directions.filter(d => {
    const p = state.players[state.active], x = p.x + d.dx, y = p.y + d.dy;
    return x >= 0 && y >= 0 && x < 5 && y < 5 && !state.walls.some(w => w.x === x && w.y === y) && !state.players.some((q, i) => i !== state.active && q.x === x && q.y === y);
  });
  self.turfEnvironment = {
    initial(seed) {
      return { size: 5, seed, turn: 0, active: 0, maxTurns: 8,
        walls: [{ x: 2, y: 1 }, { x: 2, y: 3 }],
        players: [{ x: 0, y: 2, gems: 0 }, { x: 4, y: 2, gems: 0 }],
        treasures: [{ x: 1, y: 1, value: 1 }, { x: 2, y: 2, value: 2 }, { x: 3, y: 3, value: 1 }],
        log: ['两名探险者进入遗迹。中央水晶价值两颗宝石。'] };
    },
    observe(state) {
      const end = finished(state), scores = state.players.map(p => p.gems * 25);
      const winner = scores[0] === scores[1] ? '双方平局' : `${names[scores[0] > scores[1] ? 0 : 1]}获胜`;
      return { seat: state.active,
        text: end ? `${winner}。赤狐 ${scores[0]} 分，青隼 ${scores[1]} 分。` : `第 ${state.turn + 1}/${state.maxTurns} 回合，${names[state.active]}行动。${state.log.at(-1)}`,
        state: copy(state), actions: end ? [] : legal(state).map(({ id, label }) => ({ id, label })),
        ...(end ? { scores } : {}) };
    },
    step(previous, seat, payload) {
      const state = copy(previous);
      if (finished(state)) throw Error('游戏已经结束');
      if (seat !== state.active) throw Error('当前不是该席位的回合');
      if (!payload || Object.keys(payload.args || {}).length) throw Error('移动不接受额外参数');
      const direction = legal(state).find(d => d.id === payload.action);
      if (!direction) throw Error('非法行动：越界、石墙或对方占据的格子不能进入');
      const player = state.players[seat]; player.x += direction.dx; player.y += direction.dy;
      const treasure = state.treasures.find(t => t.x === player.x && t.y === player.y);
      if (treasure) { player.gems += treasure.value; state.treasures = state.treasures.filter(t => t !== treasure); }
      state.log.push(`${names[seat]}${direction.label}到 ${String.fromCharCode(65 + player.x)}${player.y + 1}${treasure ? `，拾取 ${treasure.value} 颗宝石！` : '。'}`);
      state.turn++; state.active = (seat + 1) % 2;
      return state;
    },
  };
})();
