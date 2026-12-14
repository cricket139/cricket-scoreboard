// TV Scoreboard ke naye features yahan neeche paste karein
// TV Scoreboard Add-on: IPL & International Team Badges
(function(){
  const IPL_COLORS = {
    MI: ["#004BA0", "#D1AB3E"],
    CSK: ["#F9CD05", "#0081E9"],
    RCB: ["#EC1C24", "#111111"],
    KKR: ["#3A225D", "#B3A123"],
    SRH: ["#FF822A", "#000000"],
    RR: ["#EA1A85", "#004B8D"],
    DC: ["#00008B", "#EF1B23"],
    PBKS: ["#ED1B24", "#DCDDDF"],
    GT: ["#1B2133", "#B89B5E"],
    LSG: ["#0057E2", "#F28B00"]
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
})();
