/* E2 Weird World 3D — E2 World Starter Screen, Top-Right Nav, Profile, Chat, Map & Missions */
window.WWUI = (() => {
  const E = window.WWEntities;
  const A = window.WWAudio;

  const state = {
    charId: 'dave',
    loggedName: 'Dave',
    wallet: 1359,
    visitedRealms: new Set(['hub']),
    inventory: [
      { icon: '🏍️', name: 'Cyan Hoverbike Pass', desc: 'Ride the glowing voxel hoverbike' },
      { icon: '🐉', name: 'Sky Dragon Whistle', desc: 'Mount & fly voxel dragons' },
      { icon: '🎒', name: 'Explorer Satchel', desc: 'Carries crystals & snacks' }
    ],
    missions: [
      { id: 'ride_bike',    title: 'Ride the Cyan Hoverbike up the Sky Ramp', reward: 150, done: false },
      { id: 'fly_dragon',   title: 'Fly a dragon across Weird World', reward: 200, done: false },
      { id: 'visit_toast',  title: 'Visit Toast Valley & ride Flying Toast', reward: 150, done: false },
      { id: 'flip_gravity', title: 'Press the Gravity Flip Button', reward: 150, done: false },
      { id: 'spoon_launch', title: 'Launch from the Jam Spoon Catapult', reward: 200, done: false }
    ],
    chat: [
      { charId: 'mike', name: 'Mike · NPC', time: 'Welcome', text: 'Welcome to Weird World! Find me at La Oficina on E2 Main Street.' },
      { charId: 'hero', name: 'Kai · NPC', time: 'Tip', text: 'Try the dragon by the skyway. E to ride, Space to climb, C to descend!' }
    ],
    themeIdx: 0 // 0: Golden Day, 1: Sunset, 2: Aurora Night
  };

  let engineRef = null;
  let dialogQueue = [];
  let dialogCb = null;

  const $ = (id) => document.getElementById(id);

  try {
    const saved=JSON.parse(localStorage.getItem('weird-world-save') || 'null');
    if(saved) {
      if(E.CAST[saved.charId]){state.charId=saved.charId;state.loggedName=E.CAST[saved.charId].name;}
      if(Number.isFinite(saved.wallet))state.wallet=saved.wallet;
      if(Array.isArray(saved.visited))state.visitedRealms=new Set(saved.visited);
      state.missions.forEach(m=>{m.done=Array.isArray(saved.completed)&&saved.completed.includes(m.id);});
    }
  } catch (_) {}
  function saveProgress() {try {localStorage.setItem('weird-world-save',JSON.stringify({charId:state.charId,wallet:state.wallet,visited:[...state.visitedRealms],completed:state.missions.filter(m=>m.done).map(m=>m.id)}));}catch(_) {}}
  function refreshAvatars() {
    saveProgress();
    E.drawAvatar($('hudAvatarCv'), state.charId);
    E.drawAvatar($('profAvatarCv'), state.charId);
    const c = E.CAST[state.charId] || E.CAST.dave;
    $('profName').textContent = c.name;
    $('profSub').textContent = `Playing as ${c.name} · logged in as ${state.loggedName}`;
    $('loggedLabel').textContent = `Logged in as ${state.loggedName}.`;
    $('profWalletLbl').textContent = `Wallet ₱${state.wallet.toLocaleString()}`;
    $('walletHud').textContent = `₱${state.wallet.toLocaleString()}`;
    $('realmCount').textContent = `${state.visitedRealms.size}/${window.WWWorlds.DISTRICTS.length} Districts`;
  }

  function buildStarterCards() {
    const pick = $('charPick');
    const more = $('charPickMore');
    pick.innerHTML = '';
    more.innerHTML = '';

    Object.values(E.CAST).forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'who' + (c.id === state.charId ? ' sel' : '');
      btn.dataset.char = c.id;

      const cv = document.createElement('canvas');
      cv.width = 96;
      cv.height = 112;
      E.drawCharacterPortrait(cv, c.id);

      const lbl = document.createElement('span');
      lbl.textContent = c.name;

      const sub = document.createElement('span');
      sub.className = 'subtag';
      sub.textContent = c.tag;

      const mark = document.createElement('span');
      mark.className = 'selmark';
      mark.textContent = '✓';

      btn.append(cv, lbl, sub, mark);
      btn.addEventListener('click', () => {
        A.sfx.click();
        state.charId = c.id;
        state.loggedName = c.name;
        document.querySelectorAll('.who').forEach(el => el.classList.toggle('sel', el.dataset.char === c.id));
        refreshAvatars();
        if (engineRef) engineRef.setPlayerChar(c.id);
      });

      (c.starter ? pick : more).appendChild(btn);
    });
  }

  function closePopovers(except) {
    if (except !== 'profile') $('profilePopover').hidden = true;
    if (except !== 'people') $('peoplePopover').hidden = true;
    if (except !== 'chat') $('chatModal').hidden = true;
  }

  function renderChat() {
    const box = $('chatMessages');
    box.innerHTML = '';
    state.chat.forEach(m => {
      const row = document.createElement('div');
      row.className = 'chat-msg';
      const cv = document.createElement('canvas');
      cv.width = 48; cv.height = 48;
      E.drawAvatar(cv, m.charId);
      const bub = document.createElement('div');
      bub.className = 'chat-bubble';
      bub.innerHTML = `<div class="chat-meta">${m.name}<span>· ${m.time}</span></div><div class="chat-text"></div>`;
      bub.querySelector('.chat-text').textContent = m.text;
      row.append(cv, bub);
      box.appendChild(row);
    });
    box.scrollTop = box.scrollHeight;
  }

  function renderPeople() {
    const list = $('peopleList');
    list.innerHTML = '';
    const realmName = engineRef ? engineRef.getCurrentRealmName() : 'Weird World Hub';
    const peers = [
      { charId: state.charId, name: state.loggedName + ' (You)', loc: realmName },
      { charId: 'hero', name: 'Kai (NPC)', loc: 'Weird World Hub' },
      { charId: 'mike', name: 'Mike (NPC)', loc: 'E2 Main Street · La Oficina' },
      { charId: 'glove', name: 'G Love (NPC)', loc: 'E2 Main Street · E2 Radio' },
      { charId: 'rauru', name: 'Sage Rauru (NPC)', loc: 'Living Library' }
    ];
    $('peopleBadge').textContent = '1';
    peers.forEach(p => {
      const row = document.createElement('div');
      row.className = 'person-row';
      const cv = document.createElement('canvas');
      cv.width = 48; cv.height = 48;
      E.drawAvatar(cv, p.charId);
      const info = document.createElement('div');
      info.innerHTML = `<div>${p.name}</div><div class="person-loc">${p.loc}</div>`;
      row.append(cv, info);
      list.appendChild(row);
    });
  }

  function openModal(title, renderFn) {
    closePopovers();
    $('modalTitle').textContent = title;
    const body = $('modalBody');
    body.innerHTML = '';
    renderFn(body);
    $('modalBackdrop').hidden = false;
  }

  function openMapModal() {
    openModal('Weird World · Explore the map', (body) => {
      const grid = document.createElement('div');
      grid.className = 'map-grid';
      const cur = engineRef ? engineRef.getCurrentRealmId() : 'hub';
      const note=document.createElement('p');note.className='map-intro';note.textContent='One connected landscape. Choose a destination, then walk, ride or fly there. Bridges and roads connect 22 districts, including all 14 original Blocky World areas.';body.appendChild(note);
      const position=engineRef.getPosition();
      const chart=document.createElement('div');chart.className='world-chart extended-map';
      const bounds=window.WWWorlds.MAP_BOUNDS||{minX:-155,maxX:155,minZ:-170,maxZ:160};
      const point=(x,z)=>[(x-bounds.minX)/(bounds.maxX-bounds.minX)*100,(z-bounds.minZ)/(bounds.maxZ-bounds.minZ)*100];
      const routes=document.createElementNS('http://www.w3.org/2000/svg','svg');routes.setAttribute('viewBox','0 0 100 100');routes.setAttribute('preserveAspectRatio','none');routes.classList.add('map-routes');for(const route of window.WWWorlds.MAP_ROUTES||[]){const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');line.setAttribute('points',route.map(p=>point(p.x,p.z).join(',')).join(' '));routes.appendChild(line);}chart.appendChild(routes);
      window.WWWorlds.DISTRICTS.forEach(d=>{const [x,y]=point(d.x,d.z);const marker=document.createElement('button');marker.className='map-marker';marker.style.left=x+'%';marker.style.top=y+'%';marker.textContent=d.imported?'◆':'●';marker.title=d.name;marker.setAttribute('aria-label',d.name);marker.addEventListener('click',()=>{engineRef.setWaypoint(d.id);$('modalBackdrop').hidden=true;});chart.appendChild(marker);});
      const [px,py]=point(position.x,position.z);const you=document.createElement('span');you.className='map-you';you.style.left=Math.max(0,Math.min(100,px))+'%';you.style.top=Math.max(0,Math.min(100,py))+'%';you.textContent='You';chart.appendChild(you);body.appendChild(chart);
      window.WWWorlds.DISTRICTS.forEach(r => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'realm-card' + (r.id === cur ? ' active' : '');
        card.innerHTML = `<b>${r.name}</b><span>${r.sub}</span>`;
        card.addEventListener('click', () => {
          A.sfx.portal();
          $('modalBackdrop').hidden = true;
          if (engineRef) engineRef.setWaypoint(r.id);
        });
        grid.appendChild(card);
      });
      body.appendChild(grid);
    });
  }

  function openMissionsModal() {
    openModal('Weird World Missions', (body) => {
      state.missions.forEach(m => {
        const row = document.createElement('div');
        row.className = 'quest-row' + (m.done ? ' done' : '');
        row.innerHTML = `<div><b>${m.done ? '✓ ' : ''}${m.title}</b></div><span class="quest-reward">${m.done ? 'Completed' : `+₱${m.reward}`}</span>`;
        body.appendChild(row);
      });
    });
  }

  function openInventoryModal() {
    openModal('Inventory', (body) => {
      state.inventory.forEach(item => {
        const row = document.createElement('div');
        row.className = 'quest-row';
        row.innerHTML = `<div><b>${item.icon} ${item.name}</b><div style="font-size:12px;color:#5b6672">${item.desc}</div></div>`;
        body.appendChild(row);
      });
    });
  }

  function openWalletModal() {
    openModal('E2 Wallet', (body) => {
      const box = document.createElement('div');
      box.className = 'quest-row';
      box.innerHTML = `<div><div style="font-size:13px;color:#5b6672">Current Balance</div><div style="font-size:28px;font-weight:900;color:#b45309">₱${state.wallet.toLocaleString()}</div></div><span class="quest-reward">E2 Credits</span>`;
      body.appendChild(box);
    });
  }

  function completeMission(id) {
    const m = state.missions.find(x => x.id === id);
    if (!m || m.done) return;
    m.done = true;
    addWallet(m.reward, `Mission Complete: ${m.title}`);
  }

  function addWallet(amount, bannerMsg) {
    state.wallet += amount;
    A.sfx.reward();
    refreshAvatars();
    if (bannerMsg) showBanner('REWARD +₱' + amount, bannerMsg);
  }

  let bannerTimer = null;
  function showBanner(sub, title) {
    $('bannerSub').textContent = sub;
    $('bannerTitle').textContent = title;
    $('banner').classList.add('on');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => $('banner').classList.remove('on'), 2800);
  }

  function showDialog(charId, name, lines, onDone) {
    dialogQueue = Array.isArray(lines) ? [...lines] : [lines];
    dialogCb = onDone || null;
    $('dName').textContent = name;
    E.drawAvatar($('dFace'), charId);
    $('dText').textContent = dialogQueue.shift() || '';
    $('dialog').hidden = false;
  }

  function advanceDialog() {
    if ($('dialog').hidden) return false;
    A.sfx.click();
    if (dialogQueue.length > 0) {
      $('dText').textContent = dialogQueue.shift();
    } else {
      $('dialog').hidden = true;
      if (dialogCb) dialogCb();
    }
    return true;
  }

  function init(engine) {
    engineRef = engine;
    engineRef.setPlayerChar(state.charId);
    buildStarterCards();
    refreshAvatars();
    renderPeople();

    // Detect touch device
    if ('ontouchstart' in window && navigator.maxTouchPoints > 0 && window.innerWidth < 1024) {
      document.body.classList.add('touch');
    }

    $('moreCharsBtn').addEventListener('click', () => {
      A.sfx.click();
      const more = $('charPickMore');
      more.hidden = !more.hidden;
      $('moreCharsBtn').classList.toggle('open', !more.hidden);
    });

    $('enterWorldBtn').addEventListener('click', () => {
      engineRef.setPlayerChar(state.charId);
      A.ensure();
      A.startMusic(engineRef.getCurrentTrack());
      A.sfx.portal();
      engineRef.preparePlayCamera();
      document.getElementById('introVideo').pause();
      document.body.classList.remove('titleOn');
      showBanner('WELCOME TO WEIRD WORLD', (E.CAST[state.charId] || E.CAST.dave).name + ' entered!');
    });

    $('logoutBtn').addEventListener('click', () => {
      A.sfx.click();
      state.charId = 'dave';
      state.loggedName = 'Dave';
      buildStarterCards();
      refreshAvatars();
    });

    $('btnAvatar').addEventListener('click', () => {
      A.sfx.click();
      const p = $('profilePopover');
      const willOpen = p.hidden;
      closePopovers('profile');
      p.hidden = !willOpen;
    });

    $('btnChat').addEventListener('click', () => {
      A.sfx.click();
      const c = $('chatModal');
      const willOpen = c.hidden;
      closePopovers('chat');
      c.hidden = !willOpen;
      if (willOpen) { renderChat(); $('chatInput').focus(); }
    });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#profilePopover, #peoplePopover, #chatModal, #hudR')) closePopovers(); });
    $('chatClose').addEventListener('click', () => { $('chatModal').hidden = true; });

    $('chatForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = $('chatInput').value.trim();
      if (!txt) return;
      const now = new Date();
      const tm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      state.chat.push({ charId: state.charId, name: state.loggedName, time: tm, text: txt });
      $('chatInput').value = '';
      A.sfx.chat();
      renderChat();
    });

    $('btnPeople').addEventListener('click', () => {
      A.sfx.click();
      const p = $('peoplePopover');
      const willOpen = p.hidden;
      closePopovers('people');
      p.hidden = !willOpen;
      if (willOpen) renderPeople();
    });

    $('btnMap').addEventListener('click', () => { A.sfx.click(); openMapModal(); });

    $('btnFull').addEventListener('click', () => {
      A.sfx.click();
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    });

    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => { $(btn.dataset.close).hidden = true; });
    });
    $('modalClose').addEventListener('click', () => { $('modalBackdrop').hidden = true; });
    $('modalBackdrop').addEventListener('click', (e) => { if (e.target === $('modalBackdrop')) $('modalBackdrop').hidden = true; });

    $('profMuteBtn').addEventListener('click', () => {
      const m = A.setMuted(!A.isMuted());
      $('muteIconOn').hidden = m;
      $('muteIconOff').hidden = !m;
      if (!m) A.sfx.click();
    });

    $('profThemeBtn').addEventListener('click', () => {
      A.sfx.click();
      state.themeIdx = (state.themeIdx + 1) % 3;
      engineRef.setLightingMode(state.themeIdx);
    });

    $('profEditBtn').addEventListener('click', () => {
      A.sfx.click();
      $('profilePopover').hidden = true;
      document.body.classList.add('titleOn');
    });

    $('rowWallet').addEventListener('click', () => { A.sfx.click(); openWalletModal(); });
    $('rowMissions').addEventListener('click', () => { A.sfx.click(); openMissionsModal(); });
    $('rowInventory').addEventListener('click', () => { A.sfx.click(); openInventoryModal(); });
    $('rowSwitch').addEventListener('click', () => {
      A.sfx.click();
      $('profilePopover').hidden = true;
      document.body.classList.add('titleOn');
    });

    $('dialog').addEventListener('click', advanceDialog);
  }

  return {
    state,
    init,
    refreshAvatars,
    completeMission,
    addWallet,
    showBanner,
    showDialog,
    advanceDialog,
    openMapModal,
    isModalOpen: () => !$('profilePopover').hidden || !$('peoplePopover').hidden || !$('modalBackdrop').hidden || !$('chatModal').hidden || document.body.classList.contains('titleOn')
  };
})();
