/* E2 Weird World 3D — E2 World Starter Screen, Top-Right Nav, Profile, Chat, Map & Missions */
window.WWUI = (() => {
  const E = window.WWEntities;
  const A = window.WWAudio;

  const state = {
    charId: 'dave',
    loggedName: 'Dave',
    wallet: 1359,
    visitedRealms: new Set(['hub']),
    collectedCrystals: new Set(),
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
    places: {surveys:[],activeSurvey:null,deliveries:[],activeDelivery:null,boots:false,snackUntil:0,paints:{}},
    themeIdx: 0 // 0: Golden Day, 1: Sunset, 2: Aurora Night
  };

  let engineRef = null;
  let dialogQueue = [];
  let dialogCb = null;

  const $ = (id) => document.getElementById(id);

  try {
    const saved=JSON.parse(localStorage.getItem('weird-world-save') || 'null');
    if(saved) {
      if(E.CAST[saved.charId]){state.charId=saved.charId;state.loggedName=(typeof saved.loggedName==='string'&&saved.loggedName.trim())?saved.loggedName.trim():E.CAST[saved.charId].name;}
      else if(typeof saved.loggedName==='string'&&saved.loggedName.trim()){state.loggedName=saved.loggedName.trim();}
      if(Number.isFinite(saved.wallet))state.wallet=saved.wallet;
      if(saved.places&&typeof saved.places==='object')Object.assign(state.places,saved.places);
      if(Array.isArray(saved.inventory))state.inventory=saved.inventory.filter(i=>i&&typeof i.name==='string'&&typeof i.desc==='string').slice(0,50);
      if(Array.isArray(saved.visited))state.visitedRealms=new Set(saved.visited);
      if(Array.isArray(saved.crystals))state.collectedCrystals=new Set(saved.crystals);
      state.missions.forEach(m=>{m.done=Array.isArray(saved.completed)&&saved.completed.includes(m.id);});
    }
  } catch (_) {}
  function saveProgress() {try {localStorage.setItem('weird-world-save',JSON.stringify({charId:state.charId,loggedName:state.loggedName,wallet:state.wallet,inventory:state.inventory,places:state.places,visited:[...state.visitedRealms],crystals:[...state.collectedCrystals],completed:state.missions.filter(m=>m.done).map(m=>m.id)}));}catch(_) {}}
  function refreshAvatars() {
    saveProgress();
    E.drawAvatar($('hudAvatarCv'), state.charId);
    E.drawAvatar($('profAvatarCv'), state.charId);
    const c = E.CAST[state.charId] || E.CAST.dave;
    const displayName = (state.loggedName && state.loggedName.trim()) || c.name;
    $('profName').textContent = displayName;
    $('profSub').textContent = `Playing as ${c.name} · logged in as ${displayName}`;
    $('loggedLabel').textContent = `Logged in as ${displayName}.`;
    $('profWalletLbl').textContent = `Wallet ₱${state.wallet.toLocaleString()}`;
    $('walletHud').textContent = `₱${state.wallet.toLocaleString()}`;
    const places=window.WWWorlds.DISTRICTS.filter(d=>d.id!=='blocky');
    $('realmCount').textContent = `${places.filter(d=>state.visitedRealms.has(d.id)).length}/${places.length} Places`;
  }

  function buildStarterCards() {
    const pick = $('charPick');
    pick.innerHTML = '';

    Object.values(E.CAST).filter(c => c.starter).forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'who' + (c.id === state.charId ? ' sel' : '');
      btn.dataset.char = c.id;

      const cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 320;
      E.drawCharacterPortrait(cv, c.id);

      // Use the cropped supplied portrait art when present; retain the live 3D portrait if a file is missing.
      const portraitFile = { dave: 'dave-portrait.png', ralph: 'ralph-portrait.png', harsh: 'harsh-portrait.png', raj: 'raj-portrait.png', erm: 'erm-portrait.png' }[c.id];
      if (portraitFile) {
        const image = document.createElement('img');
        image.className = 'who-portrait';
        image.alt = `${c.name} — ${c.tag}`;
        image.loading = 'eager';
        image.decoding = 'async';
        image.src = `assets/characters/${portraitFile}`;
        image.addEventListener('load', () => {
          btn.classList.add('has-portrait-file');
          cv.style.visibility = 'hidden';
        }, { once: true });
        image.addEventListener('error', () => image.remove(), { once: true });
        btn.appendChild(image);
      }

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

      pick.appendChild(btn);
    });
  }

  function closePopovers(except) {
    if (except !== 'profile') $('profilePopover').hidden = true;
    if (except !== 'people') $('peoplePopover').hidden = true;
    if (except !== 'chat') { $('chatModal').hidden = true; if (document.activeElement === $('chatInput')) $('chatInput').blur(); }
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
      bub.querySelector(".chat-meta").textContent=m.name+" · "+m.time;
      bub.querySelector('.chat-text').textContent = m.text;
      row.append(cv, bub);
      box.appendChild(row);
    });
    box.scrollTop = box.scrollHeight;
  }

  let peopleSig = '', peopleTimer = 0;
  function whereText(loc) { return !loc || /^(Open Meadows|Weird World Hub)$/i.test(loc) ? 'on the island' : 'in ' + loc; }
  function renderPeople(force) {
    const list = $('peopleList');
    const mine = state.loggedName || 'You';
    const online = window.WWMultiplayer?.people() || [];
    const npcs = [
      { charId: 'hero', name: 'Kai', loc: 'in Weird World Hub' },
      { charId: 'mike', name: 'Mike', loc: 'in La Oficina' },
      { charId: 'glove', name: 'G Love', loc: 'at E2 Radio' },
      { charId: 'rauru', name: 'Sage Rauru', loc: 'in the Living Library' }
    ];
    $('peopleBadge').textContent = String(1 + online.length);
    // Only rebuild when who/where changed (so a tap never lands on a button that just got replaced).
    const sig = [state.charId, mine, ...online.map(o => o.id + o.name + o.loc)].join('|');
    if (!force && sig === peopleSig && list.childElementCount) return;
    peopleSig = sig;
    list.innerHTML = '';
    const row = (p, kind) => {
      const r = document.createElement('div'); r.className = 'person-row' + (kind === 'me' ? ' me' : '') + (kind === 'npc' ? ' npc' : '');
      const cv = document.createElement('canvas'); cv.width = 48; cv.height = 48; E.drawAvatar(cv, p.charId);
      const info = document.createElement('div'); info.className = 'person-info';
      const name = document.createElement('div'); name.className = 'person-name'; name.textContent = kind === 'me' ? mine + ' (you)' : p.name.replace(/ \(Player\)$/, '');
      const loc = document.createElement('div'); loc.className = 'person-loc';
      loc.textContent = kind === 'me' ? whereText(engineRef ? engineRef.getCurrentRealmName() : '') : (kind === 'npc' ? p.loc : whereText(p.loc));
      info.append(name, loc); r.append(cv, info);
      return r;
    };
    list.appendChild(row({ charId: state.charId }, 'me'));
    online.forEach(p => {
      const r = row(p, 'peer');
      if (window.WWMultiplayer?.teleportTo) {
        const go = document.createElement('button'); go.type = 'button'; go.className = 'tp-btn'; go.innerHTML = '<span aria-hidden="true">&#10148;</span> Teleport';
        const doTp = () => {
          const res = WWMultiplayer.teleportTo(p.id);
          if (res.ok) closePopovers();
          else showBanner(res.reason === 'cooldown' ? 'HOLD ON' : 'CAN\'T TELEPORT', res.reason === 'cooldown' ? 'Teleport recharges in ' + Math.ceil(res.left / 1000) + 's' : res.reason === 'realm' ? 'Could not travel to that player’s world.' : 'That player just left.');
        };
        const cd = () => { const sec = Math.ceil(WWMultiplayer.tpCooldown() / 1000); go.disabled = sec > 0; go.innerHTML = sec > 0 ? 'Wait ' + sec + 's' : '<span aria-hidden="true">&#10148;</span> Teleport'; if (sec > 0 && go.isConnected) setTimeout(cd, 300); };
        cd();
        r.classList.add('can-tp'); r.addEventListener('click', doTp); r.append(go);
      }
      list.appendChild(r);
    });
    if (!online.length) { const none = document.createElement('div'); none.className = 'people-empty'; none.textContent = 'No other players are connected to your room yet, so there is nobody to teleport to. Share your invite link from the Online button and the Teleport button will appear beside them when they join.'; list.appendChild(none); }
    const h = document.createElement('div'); h.className = 'people-sub'; h.textContent = 'In town'; list.appendChild(h);
    npcs.forEach(n => list.appendChild(row(n, 'npc')));
  }

  function openModal(title, renderFn) {
    closePopovers();
    $('modalTitle').textContent = title;
    const body = $('modalBody');
    window.WWMap?.dispose();
    $('modalBox').classList.remove('atlas-modal','storybook-atlas','place-modal','adventure-modal','collection-modal','collection-player','blocky-atlas-modal');
    body.innerHTML = '';
    renderFn(body);
    $('modalBackdrop').hidden = false;
  }

  function openMapModal() {
    openModal('Weird World - Games & places',body=>WWMap.mount(body,engineRef));
  }

  function openMissionsModal() {
    openModal('Weird World Missions', (body) => {
      window.WWPlaces?.renderMissions(body);
      state.missions.filter(m=>!m.starter).forEach(m => {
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
    if ((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0 && window.innerWidth < 1024)) {
      document.body.classList.add('touch');
      const hint=$('starter').querySelector('.starter-hint');
      hint.textContent='On mobile: left joystick moves · drag the world to look · pinch to zoom · JUMP to jump or climb · ACT to interact or ride. Map and chat are at the top right.';
    }

    $('enterWorldBtn').addEventListener('click', () => {
      engineRef.setPlayerChar(state.charId);
      A.ensure();
      A.startMusic(engineRef.getCurrentTrack());
      A.sfx.portal();
      engineRef.enterPlay();
      document.getElementById('introVideo').pause();
      document.body.classList.remove('titleOn');
      $('hudL').hidden=false;$('hudR').hidden=false;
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
    $('chatClose').addEventListener('click', () => { $('chatModal').hidden = true; $('chatInput').blur(); });

    $('chatForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = $('chatInput').value.trim();
      if (!txt) return;
      const now = new Date();
      const tm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      state.chat.push({ charId: state.charId, name: state.loggedName, time: tm, text: txt });
      window.WWMultiplayer?.chat(txt);
      $('chatInput').value = '';
      A.sfx.chat();
      renderChat();
      $('chatModal').hidden = true;
      $('chatInput').blur();
    });

    $('btnPeople').addEventListener('click', () => {
      A.sfx.click();
      const p = $('peoplePopover');
      const willOpen = p.hidden;
      closePopovers('people');
      p.hidden = !willOpen;
      if (willOpen) renderPeople(true);
    });
    setInterval(() => { if (!$('peoplePopover').hidden) renderPeople(); }, 700);

    $('btnMap').addEventListener('click', () => { A.sfx.click(); openMapModal(); });

    // Fullscreen (desktop) and the phone "rotate" button: go fullscreen, try to lock landscape, otherwise ask the player to turn the phone.
    const orient = screen.orientation;
    const unlock = () => { try { orient && orient.unlock && orient.unlock(); } catch (e) {} };
    async function landscapeFullscreen() {
      let fs = !!document.fullscreenElement;
      const el = document.documentElement;
      if (!fs) { try { const rq = el.requestFullscreen || el.webkitRequestFullscreen; if (rq) { await rq.call(el, { navigationUI: 'hide' }); fs = true; } } catch (e) {} }
      let locked = false;
      if (orient && orient.lock) { try { await orient.lock('landscape'); locked = true; } catch (e) {} }
      const portrait = window.innerHeight > window.innerWidth;
      if (locked) showBanner('LANDSCAPE', 'Fullscreen on. Tap again to exit.');
      else if (portrait || !fs) showBanner('TURN YOUR PHONE', fs ? 'Rotate sideways for a wider view.' : 'Rotate sideways for a wider view. On iPhone: Share, then Add to Home Screen for fullscreen.');
      else showBanner('FULLSCREEN', 'Tap again to exit.');
    }
    $('btnFull').addEventListener('click', () => {
      A.sfx.click();
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else { document.exitFullscreen?.(); unlock(); }
    });
    $('btnRotate').addEventListener('click', () => {
      A.sfx.click();
      if (document.fullscreenElement) { document.exitFullscreen?.(); unlock(); showBanner('FULLSCREEN OFF', 'Back to normal view.'); }
      else landscapeFullscreen();
    });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) unlock(); window.dispatchEvent(new Event('resize')); });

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
      openModal('Edit Your Name', (body) => {
        const form = document.createElement('form');
        form.style.cssText = 'display:flex;flex-direction:column;gap:12px;';
        const lbl = document.createElement('label');
        lbl.textContent = 'Display Name';
        lbl.style.cssText = 'font-weight:800;font-size:14px;color:#334155;';
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.maxLength = 24;
        inp.value = state.loggedName || (E.CAST[state.charId] || E.CAST.dave).name;
        inp.placeholder = 'Enter your name...';
        inp.style.cssText = 'padding:12px 14px;border-radius:12px;border:2px solid #cbd5e1;font:700 16px var(--ui);color:#0f172a;outline:none;';
        const btn = document.createElement('button');
        btn.type = 'submit';
        btn.textContent = 'Save Name';
        btn.style.cssText = 'padding:12px 18px;border-radius:12px;border:0;background:#2563eb;color:#fff;font:800 15px var(--ui);cursor:pointer;';
        form.append(lbl, inp, btn);
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const next = inp.value.trim().slice(0, 24);
          if (!next) return;
          state.loggedName = next;
          refreshAvatars();
          renderPeople();
          $('modalBackdrop').hidden = true;
          A.sfx.reward();
          showBanner('NAME UPDATED', `You are now ${next}`);
        });
        body.appendChild(form);
        setTimeout(() => { inp.focus(); inp.select(); }, 40);
      });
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
    saveProgress,
    receiveChat(m){state.chat.push(m);state.chat=state.chat.slice(-100);renderChat();},
    openModal,
    spend(amount){if(!Number.isFinite(amount)||amount<0||state.wallet<amount)return false;state.wallet-=amount;refreshAvatars();A.sfx.click();return true;},
    init,
    refreshAvatars,
    completeMission,
    addWallet,
    showBanner,
    showDialog,
    advanceDialog,
    openMapModal,
    openWalletModal,
    openMissionsModal,
    isCrystalCollected: (k) => state.collectedCrystals.has(k),
    markCrystalCollected: (k) => { state.collectedCrystals.add(k); saveProgress(); },
    isModalOpen: () => !$('profilePopover').hidden || !$('peoplePopover').hidden || !$('modalBackdrop').hidden || !$('chatModal').hidden || document.body.classList.contains('titleOn')
  };
})();
