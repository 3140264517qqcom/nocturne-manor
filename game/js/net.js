// 客户端网络层：WebSocket 房间、状态同步、重连与事件总线。
export class Net extends EventTarget {
  constructor() {
    super();
    this.ws = null;
    this.state = null;
    this.you = null;
    this.roomCode = null;
    this.chats = [];
    this.isHost = false;
    this.joined = false;
    this.wantConnected = true;
    this.pendingRequest = null;
    this.reconnectTimer = null;
    this.reconnectAttempt = 0;
    this.lastSession = null;
    this.clientId = sessionStorage.getItem('nocturne_client') || (crypto.randomUUID ? crypto.randomUUID() : 'c-' + Math.random().toString(36).slice(2) + Date.now());
    sessionStorage.setItem('nocturne_client', this.clientId);
    this.connected = false;
    this.wsUrl = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  }

  emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }

  connect() {
    this.wantConnected = true;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    let ws;
    try {
      ws = new WebSocket(this.wsUrl);
    } catch (err) {
      this.emit('connection', { connected: false, error: String(err) });
      return;
    }
    this.ws = ws;
    ws.addEventListener('open', () => {
      this.connected = true;
      this.reconnectAttempt = 0;
      this.emit('connection', { connected: true });
      // 重连后重新入座
      if (this.pendingRequest) {
        const msg = this.pendingRequest;
        this.pendingRequest = null;
        this._raw(msg);
      } else if (this.lastSession && this.roomCode) {
        const s = this.lastSession;
        this._raw({ type: 'join', roomCode: s.roomCode, name: s.name, role: s.role, clientId: this.clientId });
      }
    });
    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      this._handle(msg);
    });
    ws.addEventListener('close', () => {
      if (this.ws !== ws) return;
      this.connected = false;
      this.emit('connection', { connected: false });
      if (this.wantConnected && this.roomCode) {
        this.scheduleReconnect();
      }
    });
    ws.addEventListener('error', () => {});
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectAttempt++;
    const delay = Math.min(6000, 700 + this.reconnectAttempt * 600);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.wantConnected) this.connect();
    }, delay);
  }

  _raw(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  }

  _handle(msg) {
    switch (msg.type) {
      case 'hello':
        this.emit('hello', msg);
        break;
      case 'joined':
        this.roomCode = msg.roomCode;
        this.you = msg.role;
        this.isHost = !!msg.isHost;
        this.joined = true;
        this.chats = msg.chats || [];
        this.emit('joined', msg);
        break;
      case 'state':
        this.state = msg.state;
        this.you = msg.you || this.you;
        this.roomCode = msg.roomCode || this.roomCode;
        if (this.state?.players?.[this.you]) this.isHost = !!this.state.players[this.you].isHost;
        this.emit('state', this.state);
        break;
      case 'presence':
        if (this.state) {
          for (const [role, p] of Object.entries(msg.players || {})) {
            if (this.state.players[role]) Object.assign(this.state.players[role], p);
          }
        }
        this.emit('presence', msg.players);
        break;
      case 'huntUpdate':
        if (this.state) {
          this.state.hunt = msg.hunt;
          this.state.serverNow = msg.now || Date.now();
          if (msg.endingId) this.state.endingId = msg.endingId;
          for (const [role, p] of Object.entries(msg.players || {})) {
            if (this.state.players[role]) Object.assign(this.state.players[role], p);
          }
        }
        this.emit('hunt', msg);
        break;
      case 'events':
        for (const ev of msg.events || []) this.emit('event', ev);
        break;
      case 'notice':
        this.emit('notice', msg);
        break;
      case 'dialogue':
        this.emit('dialogue', msg);
        break;
      case 'puzzleResult':
        this.emit('puzzleResult', msg);
        break;
      case 'chat':
        this.chats.push(msg.chat);
        if (this.chats.length > 100) this.chats.shift();
        this.emit('chat', msg.chat);
        break;
      case 'correctZone':
        this.emit('correctZone', msg);
        break;
      case 'guardAccepted':
        this.emit('guardAccepted', msg);
        break;
      case 'pong':
        break;
      default:
        break;
    }
  }

  setSession({ name, role, roomCode }) {
    this.lastSession = { name, role, roomCode };
  }

  createRoom({ name, role }) {
    this.lastSession = { name, role, roomCode: null };
    const ok = this._raw({ type: 'create', name, role, clientId: this.clientId });
    if (!ok) {
      this.pendingRequest = { type: 'create', name, role, clientId: this.clientId };
      this.connect();
      this.emit('notice', { text: '正在连接服务器…已为你排队，连接成功后自动创建房间。', tone: 'info' });
    }
    return true;
  }

  joinRoom({ roomCode, name, role }) {
    this.lastSession = { name, role, roomCode };
    const ok = this._raw({ type: 'join', roomCode, name, role, clientId: this.clientId });
    if (!ok) {
      this.pendingRequest = { type: 'join', roomCode, name, role, clientId: this.clientId };
      this.connect();
      this.emit('notice', { text: '正在连接服务器…已为你排队，连接成功后自动加入房间。', tone: 'info' });
    }
    return true;
  }

  switchRole(role, name) {
    if (this.lastSession) this.lastSession.role = role;
    this._raw({ type: 'switchRole', role, name });
  }

  start() { this._raw({ type: 'start' }); }
  move(payload) { this._raw({ type: 'move', ...payload }); }
  readDoc(docId) { this._raw({ type: 'readDoc', docId }); }
  solvePuzzle(puzzleId, answer) { this._raw({ type: 'solvePuzzle', puzzleId, answer }); }
  npcTalk(npcId, topicId) { this._raw({ type: 'npcTalk', npcId, topicId }); }
  changeFaction(faction) { this._raw({ type: 'changeFaction', faction }); }
  makePact(to, kind) { this._raw({ type: 'makePact', to, kind }); }
  guard(windupId) { this._raw({ type: 'guard', windupId }); }
  counter() { this._raw({ type: 'counter' }); }
  revive(target) { this._raw({ type: 'revive', target }); }
  submitFinal(payload) { this._raw({ type: 'submitFinal', ...payload }); }
  forceResolve() { this._raw({ type: 'forceResolve' }); }
  chat(text) { this._raw({ type: 'chat', text }); }

  leave() {
    this.wantConnected = false;
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    try { this._raw({ type: 'leave' }); } catch {}
    this.emit('left');
    this.roomCode = null;
    this.you = null;
    this.state = null;
    this.joined = false;
    this.lastSession = null;
    this.pendingRequest = null;
    this.chats = [];
    this.isHost = false;
    if (this.ws) {
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
  }

  // 彻底退出当前房间后，重新连接以创建/加入另一个房间
  resetForNewRoom() {
    this.roomCode = null;
    this.you = null;
    this.state = null;
    this.joined = false;
    this.isHost = false;
    this.lastSession = null;
    this.chats = [];
    this.wantConnected = true;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try { this.ws.send(JSON.stringify({ type: 'leave' })); } catch {}
    }
    this.emit('left');
  }
}
