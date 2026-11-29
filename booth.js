(() => {
  const booth = document.querySelector('#booth');
  const get = id => booth.querySelector('#' + id);
  const video = get('mirror'), status = get('booth-status'), open = get('camera-on');
  const shoot = get('shoot'), stop = get('camera-off'), strip = get('strip-print');
  let generation = 0, stream;
  let audioContext;
  function playBeep(frequency = 660) {
    if (document.querySelector('#sound-toggle')?.getAttribute('aria-pressed') !== 'true') return;
    try {
      audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      const oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.12, audioContext.currentTime + .015);
      gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + .12);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + .12);
    } catch {}
  }
  function shutter() {
    if (document.querySelector('#sound-toggle')?.getAttribute('aria-pressed') !== 'true') return;
    try {
      audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
      const length = Math.floor(audioContext.sampleRate * .13);
      const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * .16));
      const source = audioContext.createBufferSource(), filter = audioContext.createBiquadFilter(), gain = audioContext.createGain();
      source.buffer = buffer; filter.type = 'highpass'; filter.frequency.value = 850; gain.gain.value = .48;
      source.connect(filter).connect(gain).connect(audioContext.destination); source.start();
    } catch {}
  }
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

  function closeCamera() {
    generation++;
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    video.hidden = true;
    open.disabled = false;
    shoot.hidden = stop.hidden = true;
    get('count').textContent = '';
  }
  function cancel() {
    closeCamera();
    status.textContent = 'Camera closed.';
  }
  stop.onclick = cancel;
  window.addEventListener('pagehide', closeCamera);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && open.disabled) cancel();
  });
  open.onclick = async () => {
    const session = ++generation;
    open.disabled = true;
    status.textContent = 'Waiting for camera permission…';
    stop.hidden = false;
    try {
      const camera = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
      if (session !== generation) { camera.getTracks().forEach(track => track.stop()); return; }
      stream = camera;
      video.srcObject = camera;
      video.hidden = false;
      await video.play();
      if (session !== generation) return;
      shoot.hidden = false;
      shoot.disabled = false;
      status.textContent = 'Ready when you are. Three seconds between poses.';
      shoot.focus();
    } catch {
      if (session !== generation) return;
      closeCamera();
      status.textContent = 'Camera unavailable. Allow camera access in your browser and try again.';
    }
  };
  shoot.onclick = async () => {
    const session = generation;
    shoot.disabled = true;
    const paper = document.createElement('canvas');
    paper.width = 520; paper.height = 1710;
    const ctx = paper.getContext('2d');
    ctx.fillStyle = '#f9f6ee'; ctx.fillRect(0,0,520,1640);
    try {
      for (let frame = 0; frame < 4; frame++) {
        status.textContent = 'Pose ' + (frame + 1) + ' of 4';
        for (let n = 3; n; n--) {
          get('count').textContent = n;
          status.textContent = 'Photo ' + (frame + 1) + ' of 4 · Smile in ' + n + '…';
          playBeep(n === 1 ? 880 : 660);
          await pause(1000);
          if (session !== generation) return;
        }
        const w = video.videoWidth, h = video.videoHeight;
        if (!w || !h || video.readyState < 2) throw Error();
        const sw = Math.min(w,h * 4/3), sh = sw * 3/4, y = 20 + frame*375;
        ctx.save(); ctx.translate(500,y); ctx.scale(-1,1);
        ctx.drawImage(video,(w-sw)/2,(h-sh)/2,sw,sh,0,0,480,360); ctx.restore();
        const pixels = ctx.getImageData(20,y,480,360);
        for (let i = 0; i < pixels.data.length; i += 4) {
          const shade = .299*pixels.data[i] + .587*pixels.data[i+1] + .114*pixels.data[i+2];
          pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = shade;
        }
        ctx.putImageData(pixels,20,y);
        shutter();
        get('count').textContent = '📸 Click!';
        status.textContent = 'Photo ' + (frame + 1) + ' captured!';
        await pause(650);
        if (session !== generation) return;
      }
      ctx.textAlign = 'center'; ctx.fillStyle = '#312d29'; ctx.font = 'italic 48px Georgia';
      ctx.fillText('Kanika at 22',260,1565);
      ctx.font = '22px monospace'; ctx.fillText('30 NOVEMBER 2026',260,1610);
      ctx.font = 'italic 24px Georgia';
      ctx.fillText(get('keepsake-caption').value.trim() || 'A little piece of my twenty-second birthday',260,1660,460);
      strip.src = paper.toDataURL('image/png');
      get('download-strip').href = strip.src;
      get('developed').hidden = false;
      status.textContent = 'Your strip is ready. Save it or take another.';
    } catch { status.textContent = 'The camera lost the picture. Open it again for a fresh strip.'; }
    finally { if (session === generation) closeCamera(); }
  };
})();
