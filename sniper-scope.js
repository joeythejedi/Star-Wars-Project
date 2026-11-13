// The scope is presentation only; both mouse and controller use the existing aim action.
export function createSniperScope() {
  const overlay = document.createElement('div');
  overlay.className = 'sniper-scope';
  overlay.hidden = true;
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML =
    '<div class="scope-lens"><i></i><b></b><span>RANGEFINDER · CROSSHAIR</span></div>';
  const style = document.createElement('style');
  style.textContent = `.sniper-scope{position:fixed;inset:0;z-index:7;pointer-events:none;display:grid;place-items:center;background:radial-gradient(circle at center,transparent 0 31vh,rgba(4,9,12,.94) 32vh)}.sniper-scope[hidden]{display:none}body.sniper-scoped #hud{position:relative;z-index:8}body.sniper-scoped #kaiju-hud,body.sniper-scoped #online-hud{z-index:8}body.sniper-scoped #reticle,body.sniper-scoped #kaiju-reticle,body.sniper-scoped #crosshair{visibility:hidden}.scope-lens{width:63vh;height:63vh;border:2px solid #a4d8bd99;border-radius:50%;position:relative;box-shadow:inset 0 0 45px #294d5280}.scope-lens i,.scope-lens b{position:absolute;background:#c4ead4b0;left:50%;top:50%;transform:translate(-50%,-50%)}.scope-lens i{width:70%;height:1px}.scope-lens b{height:70%;width:1px}.scope-lens:after{content:'';position:absolute;left:50%;top:50%;width:5px;height:5px;background:#ffb16a;border-radius:50%;transform:translate(-50%,-50%)}.scope-lens span{position:absolute;bottom:12%;width:100%;text-align:center;font:11px system-ui;letter-spacing:2px;color:#c4ead4}`;
  document.head.append(style);
  document.body.append(overlay);
  return {
    update(active) {
      overlay.hidden = !active;
      document.body.classList.toggle('sniper-scoped', !!active);
    },
    dispose() {
      document.body.classList.remove('sniper-scoped');
      overlay.remove();
      style.remove();
    },
  };
}
