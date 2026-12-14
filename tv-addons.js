// TV Scoreboard ke naye features yahan neeche paste karein
// TV Scoreboard Add-on: IPL Badges + Stadium Crowd Audio + Full Hindi AI Commentator
(function(){
  // 1. IPL Team Badges
  const IPL_COLORS = {
    MI: ["#004BA0", "#D1AB3E"], CSK: ["#F9CD05", "#0081E9"],
    RCB: ["#EC1C24", "#111111"], KKR: ["#3A225D", "#B3A123"],
    SRH: ["#FF822A", "#000000"], RR: ["#EA1A85", "#004B8D"],
    DC: ["#00008B", "#EF1B23"], PBKS: ["#ED1B24", "#DCDDDF"],
    GT: ["#1B2133", "#B89B5E"], LSG: ["#0057E2", "#F28B00"]
  };

  const origFlag = window.flag;
  window.flag = function(code){
    const c = (code || "").toUpperCase().trim();
    if(IPL_COLORS[c]){
      const [bg, ring] = IPL_COLORS[c];
      return `<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="${bg}"/><circle cx="30" cy="30" r="26" fill="none" stroke="${ring}" stroke-width="3"/><text x="30" y="36" font-size="16" font-weight="900" fill="#fff" text-anchor="middle">${c}</text></svg>`;
    }
    return typeof origFlag === "function" ? origFlag(code) : "";
  };

  // 2. Team & Shot Full Names for Natural Hindi Pronunciation
  const TEAM_NAMES = {
    IND: "India", SL: "Sri Lanka", AUS: "Australia", ENG: "England",
    PAK: "Pakistan", SA: "South Africa", NZ: "New Zealand", BAN: "Bangladesh",
    AFG: "Afghanistan", WI: "West Indies", MI: "Mumbai Indians",
    CSK: "Chennai Super Kings", RCB: "Royal Challengers Bengaluru",
    KKR: "Kolkata Knight Riders", SRH: "Sunrisers Hyderabad",
    RR: "Rajasthan Royals", DC: "Delhi Capitals", PBKS: "Punjab Kings",
    GT: "Gujarat Titans", LSG: "Lucknow Super Giants"
  };

  const ZONE_HINDI = {
    "DEEP POINT": "deep point", "COVER": "cover", "LONG OFF": "long off",
    "STRAIGHT": "saamne ki disha", "LONG ON": "long on",
    "DEEP MID WICKET": "deep mid-wicket", "SQUARE LEG": "square leg",
    "FINE LEG": "fine leg", "THIRD MAN": "third man"
  };

  function teamSpeak(code){
    const c = (code || "").toUpperCase().trim();
    return TEAM_NAMES[c] || c;
  }

  // 3. Stadium Crowd Background Audio Engine (Web Audio API)
  let audioCtx = null;
  let crowdGain = null;
  let crowdFilter = null;
  let crowdOn = true;
  let aiVoiceOn = true;
  let crowdStarted = false;

  function initCrowdAudio(){
    if(crowdStarted) return;
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return;
      audioCtx = new AC();

      // Generate warm stadium crowd murmur buffer
      const bufSize = audioCtx.sampleRate * 4;
      const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
      for(let i = 0; i < bufSize; i++){
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }

      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      crowdFilter = audioCtx.createBiquadFilter();
      crowdFilter.type = "bandpass";
      crowdFilter.frequency.value = 420;
      crowdFilter.Q.value = 0.9;

      crowdGain = audioCtx.createGain();
      crowdGain.gain.value = crowdOn ? 0.16 : 0;

      // Subtle crowd wave modulation
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.frequency.value = 0.22;
      lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain);
      lfoGain.connect(crowdGain.gain);

      noise.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(audioCtx.destination);

      noise.start();
      lfo.start();
      crowdStarted = true;
      updateAudioUI();
    }catch(e){}
  }

  function triggerCrowdCheer(){
    if(!crowdOn || !audioCtx || !crowdGain || !crowdFilter) return;
    try{
      if(audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      crowdFilter.frequency.cancelScheduledValues(now);
      crowdGain.gain.cancelScheduledValues(now);
      crowdFilter.frequency.setValueAtTime(420, now);
      crowdFilter.frequency.linearRampToValueAtTime(880, now + 0.35);
      crowdFilter.frequency.linearRampToValueAtTime(420, now + 3.8);

      crowdGain.gain.setValueAtTime(0.16, now);
      crowdGain.gain.linearRampToValueAtTime(0.42, now + 0.3);
      crowdGain.gain.linearRampToValueAtTime(0.16, now + 3.8);
    }catch(e){}
  }

  function setCrowdState(enabled){
    crowdOn = !!enabled;
    if(crowdGain && audioCtx){
      crowdGain.gain.setValueAtTime(crowdOn ? 0.16 : 0, audioCtx.currentTime);
    }
    updateAudioUI();
  }

  function setAiState(enabled){
    aiVoiceOn = !!enabled;
    if(!aiVoiceOn && window.speechSynthesis) window.speechSynthesis.cancel();
    updateAudioUI();
  }

  // 4. Floating Audio Control Bar on TV Screen
  const bar = document.createElement("div");
  bar.style.cssText = "position:fixed;bottom:46px;right:8px;z-index:9999;display:flex;gap:6px;align-items:center";
  bar.innerHTML = `
    <button id="tvCrowdBtn" style="background:#0f2d52;color:#f8c843;border:1px solid #f8c843;border-radius:14px;padding:4px 9px;font-size:10px;font-weight:900;cursor:pointer">🏟️ CROWD: ON</button>
    <button id="tvAiBtn" style="background:#16a34a;color:#fff;border:1px solid #4ade80;border-radius:14px;padding:4px 9px;font-size:10px;font-weight:900;cursor:pointer">🎙️ AI: ON</button>
  `;
  document.body.appendChild(bar);

  function updateAudioUI(){
    const cb = document.getElementById("tvCrowdBtn");
    const ab = document.getElementById("tvAiBtn");
    const topAi = document.getElementById("aib");
    if(cb){
      cb.textContent = crowdOn ? "🏟️ CROWD: ON" : "🔇 CROWD: OFF";
      cb.style.opacity = crowdOn ? "1" : "0.6";
    }
    if(ab){
      ab.textContent = aiVoiceOn ? "🎙️ AI: ON" : "🤫 AI: OFF";
      ab.style.background = aiVoiceOn ? "#16a34a" : "#334155";
      ab.style.borderColor = aiVoiceOn ? "#4ade80" : "#64748b";
    }
    if(topAi){
      topAi.textContent = aiVoiceOn ? "🔊 AI" : "🔇 OFF";
      topAi.classList.toggle("off", !aiVoiceOn);
    }
  }

  function unlockAllAudio(){
    initCrowdAudio();
    if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    if(window.speechSynthesis && window.speechSynthesis.paused) window.speechSynthesis.resume();
  }

  document.body.addEventListener("click", unlockAllAudio);
  document.body.addEventListener("touchstart", unlockAllAudio);

  document.getElementById("tvCrowdBtn").onclick = (e) => {
    e.stopPropagation();
    unlockAllAudio();
    setCrowdState(!crowdOn);
  };

  document.getElementById("tvAiBtn").onclick = (e) => {
    e.stopPropagation();
    unlockAllAudio();
    setAiState(!aiVoiceOn);
  };

  window.togAI = function(e){
    if(e) e.stopPropagation();
    unlockAllAudio();
    setAiState(!aiVoiceOn);
  };

  // 5. Natural Hindi TV Commentator Voice Engine
  let hindiVoice = null;
  function loadVoices(){
    if(!window.speechSynthesis) return;
    const voices = window.speechSynthesis.getVoices();
    hindiVoice = voices.find(v => v.lang && v.lang.toLowerCase().includes("hi")) || null;
  }
  if(window.speechSynthesis){
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function speakTV(text){
    if(!aiVoiceOn || !text || !window.speechSynthesis) return;
    try{
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "hi-IN";
      if(hindiVoice) u.voice = hindiVoice;
      u.rate = 1.03;
      u.pitch = 1.02;
      u.onstart = () => {
        if(crowdOn && crowdGain && audioCtx) crowdGain.gain.setValueAtTime(0.09, audioCtx.currentTime);
      };
      u.onend = () => {
        if(crowdOn && crowdGain && audioCtx) crowdGain.gain.setValueAtTime(0.16, audioCtx.currentTime);
      };
      window.speechSynthesis.speak(u);
    }catch(e){}
  }

  // 6. Track Every Score, Ball, Bowler & Innings Change
  let prev = {
    initialized: false,
    eventId: null,
    runs: 0,
    wickets: 0,
    balls: 0,
    bowler: "",
    batTeam: "",
    target: 0,
    strikerRuns: 0
  };

  function pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }

  function buildFullCommentary(d){
    const r = Number(d.runs) || 0;
    const w = Number(d.wickets) || 0;
    const b = Number(d.balls) || 0;
    const ov = Math.floor(b / 6) + "." + (b % 6);
    const team = teamSpeak(d.batTeam);
    const bowlTeam = teamSpeak(d.bowlTeam);
    const striker = (d.striker && d.striker.name) ? d.striker.name : "Batsman";
    const sRuns = Number(d.striker?.r) || 0;
    const bowler = (d.bowler && d.bowler.name) ? d.bowler.name : "Bowler";
    const zone = ZONE_HINDI[(d.shotZone || "DEEP POINT").toUpperCase()] || "deep point";
    const ev = String(d.lastEventText || "").toUpperCase();
    const scoreSummary = `${team} ka score ${r} run, ${w} wicket ke nuksan par.`;

    let line = "";

    // A. Ball-by-ball / Event Triggered
    if(d.eventId && d.eventId !== prev.eventId){
      if(ev === "4"){
        triggerCrowdCheer();
        line = pick([
          `Kya shaandaar chauka! ${striker} ne ball ko ${zone} ki disha mein bhej kar 4 run bator liye! ${scoreSummary}`,
          `Zabardast shot ${striker} ke balle se! Gend tezi se ${zone} boundary ke paar, 4 run! ${scoreSummary}`
        ]);
      } else if(ev === "6"){
        triggerCrowdCheer();
        line = pick([
          `Gagan-chumbi chhakka! ${striker} ne ball ko darshakon ke beech pahuncha diya, poore 6 run! ${scoreSummary}`,
          `Utha kar khela aur seedha boundary ke bahar! ${striker} ka behtareen chhakka! ${scoreSummary}`
        ]);
      } else if(ev === "W"){
        triggerCrowdCheer();
        const outInfo = (d.lastWicket && d.lastWicket !== "--") ? `${d.lastWicket} pavilion laute.` : "";
        line = `Out! Bada wicket gira! ${bowler} ko mili badi safalta! ${outInfo} ${scoreSummary}`;
      } else if(ev === "WD"){
        line = `Wide ball ka ishara umpire dwara, ${team} ke khate mein ek extra run juda. ${scoreSummary}`;
      } else if(ev === "NB"){
        triggerCrowdCheer();
        line = `No ball! Overstep kar gaye ${bowler}, ek extra run aur ab agli gend hogi free hit! ${scoreSummary}`;
      } else if(ev === "0"){
        line = pick([
          `Achhi gendbaazi ${bowler} dwara, ${striker} ne samman diya, koi run nahi.`,
          `Sateek line aur length, dot ball! Score abhi bhi ${r} run ${w} wicket par.`
        ]);
      } else if(ev === "1" || ev === "2" || ev === "3"){
        line = `Tezi ke saath bhaag kar ${ev} run poore kiye, aur iske saath ${scoreSummary}`;
      } else if(ev === "2ND INN"){
        line = `Doosri paari ki shuruaat ho chuki hai! ${team} ko jeet ke liye ${d.target} runon ka lakshya mila hai.`;
      }

      // Milestone Check (50 or 100)
      if(prev.strikerRuns < 50 && sRuns >= 50){
        line += ` Aur isi ke saath ${striker} ka shaandaar ardh-shatak poora hua!`;
      } else if(prev.strikerRuns < 100 && sRuns >= 100){
        line += ` Aur isi ke saath ${striker} ne apna shandaar shatak poora kar liya hai!`;
      }
    }
    // B. Bowler Changed Manually
    else if(bowler && prev.bowler && bowler !== prev.bowler){
      line = `Gendbaazi mein badlaav, ab ${bowlTeam} ki taraf se naye bowler ${bowler} attack par aaye hain.`;
    }
    // C. Manual Score / Setup Saved
    else if(r !== prev.runs || w !== prev.wickets || b !== prev.balls || d.batTeam !== prev.batTeam){
      line = `Score update! ${ov} over ke baad ${scoreSummary}`;
      if(Number(d.target) > 0){
        const need = Math.max(0, Number(d.target) - r);
        line += ` Jeet ke liye ab ${need} runon ki zaroorat hai.`;
      }
    }

    return line;
  }

  // Hook into existing draw() without modifying index.html
  let suppressBaseSay = false;
  window.say = function(t){
    if(suppressBaseSay) return;
    speakTV(t);
  };

  const origDraw = window.draw;
  window.draw = function(d){
    suppressBaseSay = true;
    if(typeof origDraw === "function") origDraw(d);
    suppressBaseSay = false;

    if(!d) return;

    // Sync Remote AI & Crowd Toggles if controlled from Admin
    if(typeof d.tvAiEnabled === "boolean" && d.tvAiEnabled !== aiVoiceOn){
      setAiState(d.tvAiEnabled);
    }
    if(typeof d.tvCrowdEnabled === "boolean" && d.tvCrowdEnabled !== crowdOn){
      setCrowdState(d.tvCrowdEnabled);
    }

    if(!prev.initialized){
      prev = {
        initialized: true,
        eventId: d.eventId || null,
        runs: Number(d.runs) || 0,
        wickets: Number(d.wickets) || 0,
        balls: Number(d.balls) || 0,
        bowler: d.bowler?.name || "",
        batTeam: d.batTeam || "",
        target: Number(d.target) || 0,
        strikerRuns: Number(d.striker?.r) || 0
      };
      return;
    }

    const commentary = buildFullCommentary(d);
    if(commentary) speakTV(commentary);

    prev = {
      initialized: true,
      eventId: d.eventId || prev.eventId,
      runs: Number(d.runs) || 0,
      wickets: Number(d.wickets) || 0,
      balls: Number(d.balls) || 0,
      bowler: d.bowler?.name || "",
      batTeam: d.batTeam || "",
      target: Number(d.target) || 0,
      strikerRuns: Number(d.striker?.r) || 0
    };
  };
})();
