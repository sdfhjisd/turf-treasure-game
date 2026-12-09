(() => {
  let frame = null, turn = null, init = null;
  const names = ['赤狐', '青隼'];
  const directions = { north: [0,-1], east: [1,0], south: [0,1], west: [-1,0] };
  const send = message => parent.postMessage(message, '*');
  function render() {
    if (!frame?.state) return;
    const state = frame.state, board = document.querySelector('#board'); board.replaceChildren();
    document.querySelector('#round').textContent = frame.scores ? '探索结束' : `${Math.min(state.turn + 1, state.maxTurns)} / ${state.maxTurns}`;
    document.querySelector('#status').textContent = frame.text;
    document.querySelector('#hint').textContent = turn ? '轮到你 · 点击金色描边格子移动' : frame.scores ? '回放模式 · 拖动平台时间轴查看历史' : '观看模式 · 等待玩家行动';
    for (let seat = 0; seat < 2; seat++) {
      document.querySelector(`#score-${seat}`).textContent = String(state.players[seat].gems * 25);
      document.querySelector(seat === 0 ? '.explorer.red' : '.explorer.blue').classList.toggle('active', !frame.scores && state.active === seat);
    }
    const playable = new Map();
    if (turn && !frame.scores) for (const action of turn.legal_actions) {
      const d = directions[action.action], player = state.players[state.active];
      if (d) playable.set(`${player.x + d[0]},${player.y + d[1]}`, action.action);
    }
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const button = document.createElement('button'); const action = playable.get(`${x},${y}`);
      button.className = 'cell'; button.type = 'button'; button.disabled = !action;
      button.setAttribute('aria-label', `${String.fromCharCode(65 + x)}${y + 1}${action ? ' 可移动' : ''}`);
      const coord = document.createElement('span'); coord.className = 'coord'; coord.textContent = `${String.fromCharCode(65+x)}${y+1}`; button.append(coord);
      if (state.walls.some(w => w.x === x && w.y === y)) button.classList.add('wall');
      const treasure = state.treasures.find(t => t.x === x && t.y === y);
      if (treasure) { const gem = document.createElement('span'); gem.className = `gem ${treasure.value === 2 ? 'large' : ''}`; gem.textContent = '◆'; button.append(gem); }
      const seat = state.players.findIndex(p => p.x === x && p.y === y);
      if (seat !== -1) { const piece = document.createElement('span'); piece.className = `player ${seat ? 'blue' : 'red'}`; piece.textContent = seat ? '隼' : '狐'; button.append(piece); }
      if (action) { button.classList.add('legal'); button.onclick = () => { const id = turn.turn_id; turn = null; render(); send({ type: 'stage.action', turn_id: id, payload: { action, args: {} } }); }; }
      board.append(button);
    }
  }
  window.addEventListener('message', event => {
    if (event.source !== parent || !event.data) return;
    if (event.data.type === 'stage.init') { init = event.data; clearInterval(readyTimer); }
    if (event.data.type === 'stage.state') frame = event.data.state;
    if (event.data.type === 'stage.turn_request') turn = event.data.turn;
    render();
  });
  for (let seat = 0; seat < 2; seat++) document.querySelector(`#focus-${seat}`).onclick = () => send({ type: 'stage.focus_seat', seat_id: init?.seats?.[seat]?.seat_id || `seat${seat+1}` });
  const ready = () => send({ type: 'stage.ready', handles_input: true });
  const readyTimer = setInterval(ready, 500); ready();
})();
