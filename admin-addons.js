// Admin ke naye features yahan neeche paste karein
// Admin Controller Add-on: 1-Tap Bowler Roster + 2nd Innings + New Match (IPL/Custom Teams)
(function(){
  const TEAMS = [
    "IND","SL","AUS","ENG","PAK","SA","NZ","BAN","AFG","WI",
    "MI","CSK","RCB","KKR","SRH","RR","DC","PBKS","GT","LSG","CUSTOM"
  ];

  // 1. Add-on CSS
  const st = document.createElement("style");
  st.textContent = `
    .bw-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:7px}
    .bw-head span{font-size:12px;font-weight:bold;color:#93c5fd}
    .btn-add-bw{background:#16a34a;font-size:12px;padding:5px 10px;border-radius:8px}
    .ov-alert{background:#f8c843;color:#000;font-size:11px;font-weight:bold;padding:4px 8px;border-radius:6px;text-align:center;margin-bottom:7px;display:none}
    .bw-chips{display:flex;flex-wrap:wrap;gap:6px}
    .bw-chip{background:#0a1d33;border:1px solid #2b547e;color:#e2ecf5;font-size:12px;padding:7px 10px;border-radius:8px;font-weight:bold}
    .bw-chip.active{background:#14532d;border:2px solid #f8c843;color:#f8c843}
    .btn-2nd{background:linear-gradient(90deg,#0284c7,#2563eb);width:100%;font-size:14px;padding:11px;margin-top:7px}
    .btn-nm{background:linear-gradient(90deg,#059669,#10b981);width:100%;font-size:14px;padding:11px;margin-top:7px}
    .ao-modal{position:fixed;inset:0;background:rgba(2,8,18,0.88);z-index:9999;display:none;align-items:center;justify-content:center;padding:12px;overflow-y:auto}
    .ao-box{background:#102944;border:2px solid #f8c843;border-radius:14px;padding:14px;width:100%;max-width:440px;color:#fff}
    .ao-box h3{margin:0 0 8px;color:#f8c843;font-size:16px;text-align:center}
    .ao-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .ao-box label{display:block;font-size:11px;color:#b8c7d9;margin-top:7px;margin-bottom:2px}
    .ao-box input,.ao-box select{width:100%;padding:9px;border-radius:8px;border:1px solid #2b547e;background:#0a1d33;color:#fff;font-size:13px}
    .ao-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
  `;
  document.head.appendChild(st);

  // 2. Inject Bowler Roster Card & Match Control Buttons
  const wrap = document.querySelector(".wrap");
  const playersCard = document.getElementById("pPlayers")?.closest(".card");
  if(wrap && playersCard){
    const bwCard = document.createElement("div");
    bwCard.className = "card";
    bwCard.innerHTML = `
      <div class="bw-head">
        <span>⚾ Bowler Chunein (1-Tap Auto Stats)</span>
        <button class="btn-add-bw" id="aoAddBwBtn">+ New Bowler</button>
      </div>
      <div class="ov-alert" id="aoOvAlert">⚠️ OVER COMPLETE! Agla Bowler select karein</div>
      <div class="bw-chips" id="aoBwChips"></div>
    `;
    playersCard.insertAdjacentElement("afterend", bwCard);
  }

  const undoBtn = document.querySelector("button[onclick='undoBall()']");
  const scoreCard = undoBtn?.closest(".card");
  if(scoreCard){
    const ctrlDiv = document.createElement("div");
    ctrlDiv.innerHTML = `
      <button class="btn-2nd" id="ao2ndBtn">🔄 Start 2nd Innings (Auto Target &amp; Swap)</button>
      <button class="btn-nm" id="aoNewMatchBtn">🆕 New Match Setup (IPL / Any Team)</button>
    `;
    scoreCard.appendChild(ctrlDiv);
  }

  // 3. Inject Modals (New Match + 2nd Innings)
  const teamOpts = TEAMS.map(t => `<option value="${t}">${t === "CUSTOM" ? "✏️ Custom Team Name..." : t}</option>`).join("");
  const modalWrap = document.createElement("div");
  modalWrap.innerHTML = `
    <div class="ao-modal" id="aoNewModal">
      <div class="ao-box">
        <h3>🆕 Naya Match Shuru Karein</h3>
        <label>Match Format (Overs)</label>
        <select id="nmFormat">
          <option value="20">IPL / T20 (20 Overs)</option>
          <option value="50">ODI Match (50 Overs)</option>
          <option value="10">T10 Match (10 Overs)</option>
          <option value="custom">Custom Overs</option>
        </select>
        <input id="nmCustomOv" type="number" placeholder="Total Overs likhein (e.g. 15)" style="display:none;margin-top:6px">

        <div class="ao-grid">
          <div>
            <label>Batting Team (Pehle Batting)</label>
            <select id="nmBatSel">${teamOpts}</select>
            <input id="nmBatCustom" placeholder="Team short name (e.g. RPR)" style="display:none;margin-top:5px">
          </div>
          <div>
            <label>Bowling Team (Pehle Bowling)</label>
            <select id="nmBowlSel">${teamOpts}</select>
            <input id="nmBowlCustom" placeholder="Team short name (e.g. STN)" style="display:none;margin-top:5px">
          </div>
        </div>

        <div class="ao-grid">
          <div><label>Striker (Batsman 1)</label><input id="nmOp1" value="Rohit Sharma"></div>
          <div><label>Non-Striker (Batsman 2)</label><input id="nmOp2" value="Virat Kohli"></div>
        </div>

        <label>Opening Bowler (Pehla Bowler)</label>
        <input id="nmBw1" value="J. Bumrah">

        <div class="ao-btns">
          <button style="background:#334155;font-size:14px" id="nmCancel">Cancel</button>
          <button style="background:#f8c843;color:#000;font-size:14px" id="nmStart">✔ Start Match</button>
        </div>
      </div>
    </div>

    <div class="ao-modal" id="ao2ndModal">
      <div class="ao-box">
        <h3>🔄 2nd Innings Shuru Karein</h3>
        <div class="ao-grid">
          <div><label>2nd Inn Batting Team</label><input id="s2Bat" readonly></div>
          <div><label>Target Runs</label><input id="s2Target" type="number"></div>
        </div>
        <div class="ao-grid">
          <div><label>New Striker (Batsman 1)</label><input id="s2Op1" placeholder="Batsman 1 naam"></div>
          <div><label>New Non-Striker (Batsman 2)</label><input id="s2Op2" placeholder="Batsman 2 naam"></div>
        </div>
        <label>Opening Bowler</label>
        <input id="s2Bw1" placeholder="Bowler naam">
        <div class="ao-btns">
          <button style="background:#334155;font-size:14px" id="s2Cancel">Cancel</button>
          <button style="background:#0284c7;font-size:14px" id="s2Start">✔ Start 2nd Inn</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modalWrap);

  // 4. Bowler Roster Logic
  function saveBowlerToRoster(){
    if(typeof state === "undefined") return;
    if(!state.bowlersList) state.bowlersList = {};
    const name = (state.bowler && state.bowler.name) ? state.bowler.name.trim() : "";
    if(!name) return;
    state.bowlersList[name.toLowerCase()] = {
      name: name,
      balls: Number(state.bowler.balls)||0,
      r: Number(state.bowler.r)||0,
      w: Number(state.bowler.w)||0,
      style: state.bowlStyle || "RIGHT ARM FAST"
    };
  }

  function renderChips(){
    const box = document.getElementById("aoBwChips");
    if(!box || typeof state === "undefined") return;
    saveBowlerToRoster();
    box.innerHTML = "";
    const curName = (state.bowler?.name || "").trim().toLowerCase();
    Object.values(state.bowlersList || {}).forEach(bw => {
      const btn = document.createElement("button");
      btn.className = "bw-chip" + (bw.name.toLowerCase() === curName ? " active" : "");
      btn.textContent = `${bw.name} (${fmtOv(bw.balls)}-${bw.r}-${bw.w})`;
      btn.onclick = () => {
        if(bw.name.toLowerCase() === curName) return;
        saveHistory();
        saveBowlerToRoster();
        state.bowler = { name: bw.name, balls: bw.balls||0, r: bw.r||0, w: bw.w||0 };
        if(bw.style) state.bowlStyle = bw.style;
        syncInputs(); render(); syncToServer();
      };
      box.appendChild(btn);
    });
    const al = document.getElementById("aoOvAlert");
    if(al) al.style.display = (state.balls > 0 && state.balls % 6 === 0) ? "block" : "none";
  }

  function addOrSwitchBowler(){
    const raw = prompt("Naye Bowler ka naam likhein:", "");
    if(!raw || !raw.trim()) return;
    const clean = raw.trim();
    saveHistory();
    saveBowlerToRoster();
    const ex = state.bowlersList[clean.toLowerCase()];
    if(ex){
      state.bowler = { name: ex.name, balls: ex.balls||0, r: ex.r||0, w: ex.w||0 };
    } else {
      state.bowler = { name: clean, balls: 0, r: 0, w: 0 };
      saveBowlerToRoster();
    }
    syncInputs(); render(); syncToServer();
  }

  // Hook existing render() & changeBowler()
  const origRender = window.render;
  window.render = function(){
    if(typeof origRender === "function") origRender();
    renderChips();
  };
  window.changeBowler = addOrSwitchBowler;
  document.getElementById("aoAddBwBtn")?.addEventListener("click", addOrSwitchBowler);

  // 5. New Match Modal Events
  const nmModal = document.getElementById("aoNewModal");
  const nmFormat = document.getElementById("nmFormat");
  const nmCustomOv = document.getElementById("nmCustomOv");
  const nmBatSel = document.getElementById("nmBatSel");
  const nmBowlSel = document.getElementById("nmBowlSel");
  const nmBatCustom = document.getElementById("nmBatCustom");
  const nmBowlCustom = document.getElementById("nmBowlCustom");

  nmFormat.onchange = () => { nmCustomOv.style.display = nmFormat.value === "custom" ? "block" : "none"; };
  nmBatSel.onchange = () => { nmBatCustom.style.display = nmBatSel.value === "CUSTOM" ? "block" : "none"; };
  nmBowlSel.onchange = () => { nmBowlCustom.style.display = nmBowlSel.value === "CUSTOM" ? "block" : "none"; };

  function openNewMatchModal(){
    nmBatSel.value = "MI";
    nmBowlSel.value = "CSK";
    nmBatCustom.style.display = "none";
    nmBowlCustom.style.display = "none";
    nmModal.style.display = "flex";
  }

  window.resetMatch = openNewMatchModal;
  document.getElementById("aoNewMatchBtn")?.addEventListener("click", openNewMatchModal);
  document.getElementById("nmCancel").onclick = () => { nmModal.style.display = "none"; };

  document.getElementById("nmStart").onclick = () => {
    const bat = (nmBatSel.value === "CUSTOM" ? nmBatCustom.value : nmBatSel.value).trim().toUpperCase() || "TEAM A";
    const bowl = (nmBowlSel.value === "CUSTOM" ? nmBowlCustom.value : nmBowlSel.value).trim().toUpperCase() || "TEAM B";
    const maxOv = nmFormat.value === "custom" ? (Number(nmCustomOv.value)||20) : Number(nmFormat.value);
    const op1 = document.getElementById("nmOp1").value.trim() || "Batsman 1";
    const op2 = document.getElementById("nmOp2").value.trim() || "Batsman 2";
    const bw1 = document.getElementById("nmBw1").value.trim() || "Bowler 1";

    saveHistory();
    state.batTeam = bat;
    state.bowlTeam = bowl;
    state.runs = 0; state.wickets = 0; state.balls = 0;
    state.target = 0; state.maxOvers = maxOv;
    state.recentBalls = []; state.oversHistory = []; state.bowlersList = {};
    state.lastWicket = "--";
    state.lastEventText = "LIVE";
    state.eventId = Date.now();
    state.striker = { name: op1, r: 0, b: 0, fours: 0, sixes: 0 };
    state.nonStriker = { name: op2, r: 0, b: 0, fours: 0, sixes: 0 };
    state.bowler = { name: bw1, balls: 0, r: 0, w: 0 };
    state.tickerText = `SUBSCRIBE CHANNEL • ${bat} vs ${bowl} LIVE`;
    saveBowlerToRoster();
    nmModal.style.display = "none";
    syncInputs(); render(); syncToServer();
  };

  // 6. 2nd Innings Modal Events
  const s2Modal = document.getElementById("ao2ndModal");
  document.getElementById("ao2ndBtn")?.addEventListener("click", () => {
    document.getElementById("s2Bat").value = state.bowlTeam || "TEAM B";
    document.getElementById("s2Target").value = (Number(state.runs)||0) + 1;
    document.getElementById("s2Op1").value = "";
    document.getElementById("s2Op2").value = "";
    document.getElementById("s2Bw1").value = "";
    s2Modal.style.display = "flex";
  });
  document.getElementById("s2Cancel").onclick = () => { s2Modal.style.display = "none"; };

  document.getElementById("s2Start").onclick = () => {
    const oldBat = state.batTeam || "IND";
    const oldBowl = state.bowlTeam || "SL";
    const targetRuns = Number(document.getElementById("s2Target").value) || ((Number(state.runs)||0) + 1);
    const op1 = document.getElementById("s2Op1").value.trim() || "Batsman 1";
    const op2 = document.getElementById("s2Op2").value.trim() || "Batsman 2";
    const bw1 = document.getElementById("s2Bw1").value.trim() || "Bowler 1";

    saveHistory();
    state.batTeam = oldBowl;
    state.bowlTeam = oldBat;
    state.target = targetRuns;
    state.runs = 0; state.wickets = 0; state.balls = 0;
    state.recentBalls = []; state.oversHistory = []; state.bowlersList = {};
    state.lastWicket = "--";
    state.lastEventText = "2ND INN";
    state.eventId = Date.now();
    state.striker = { name: op1, r: 0, b: 0, fours: 0, sixes: 0 };
    state.nonStriker = { name: op2, r: 0, b: 0, fours: 0, sixes: 0 };
    state.bowler = { name: bw1, balls: 0, r: 0, w: 0 };
    state.tickerText = `SUBSCRIBE CHANNEL • ${state.batTeam} NEED ${targetRuns} RUNS TO WIN`;
    saveBowlerToRoster();
    s2Modal.style.display = "none";
    syncInputs(); render(); syncToServer();
  };

  renderChips();
})();
// Remote TV Audio Controls inside Admin Controller
(function(){
  const topBar = document.querySelector(".top-bar");
  if(!topBar || typeof state === "undefined") return;

  const box = document.createElement("div");
  box.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:8px";
  box.innerHTML = `
    <button id="admTvAiBtn" style="background:#16a34a;font-size:12px;padding:9px;border-radius:10px">🎙️ TV AI Voice: ON</button>
    <button id="admTvCrowdBtn" style="background:#0f2d52;border:1px solid #f8c843;color:#f8c843;font-size:12px;padding:9px;border-radius:10px">🏟️ TV Crowd: ON</button>
  `;
  topBar.insertAdjacentElement("afterend", box);

  function refreshRemoteBtns(){
    const aiOn = state.tvAiEnabled !== false;
    const crOn = state.tvCrowdEnabled !== false;
    const b1 = document.getElementById("admTvAiBtn");
    const b2 = document.getElementById("admTvCrowdBtn");
    if(b1){
      b1.textContent = aiOn ? "🎙️ TV AI Voice: ON" : "🤫 TV AI Voice: OFF (My Mic)";
      b1.style.background = aiOn ? "#16a34a" : "#475569";
    }
    if(b2){
      b2.textContent = crOn ? "🏟️ TV Crowd: ON" : "🔇 TV Crowd: OFF";
      b2.style.opacity = crOn ? "1" : "0.6";
    }
  }

  document.getElementById("admTvAiBtn").onclick = () => {
    state.tvAiEnabled = (state.tvAiEnabled === false);
    refreshRemoteBtns();
    if(typeof syncToServer === "function") syncToServer();
  };

  document.getElementById("admTvCrowdBtn").onclick = () => {
    state.tvCrowdEnabled = (state.tvCrowdEnabled === false);
    refreshRemoteBtns();
    if(typeof syncToServer === "function") syncToServer();
  };

  const prevR = window.render;
  window.render = function(){
    if(typeof prevR === "function") prevR();
    refreshRemoteBtns();
  };
  refreshRemoteBtns();
})();
