(() => {
  const button = document.querySelector('#listen');
  const blow = document.querySelector('#blow');
  const hint = document.querySelector('#breath-status');
  let attempt = 0, stream, audio, frame, timeout;
  function end() {
    attempt++;
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    if (audio) audio.close().catch(() => {});
    audio = null;
    button.disabled = false;
  }
  blow.addEventListener('click', () => {
    end();
    button.hidden = document.querySelector('.candle').classList.contains('out');
    hint.textContent = '';
  });
  window.addEventListener('pagehide', end);
  document.addEventListener('visibilitychange', () => { if(document.hidden){ end(); hint.textContent=''; } });
  button.onclick = async () => {
    end();
    const current = attempt;
    button.disabled = true;
    hint.textContent = 'Allow the microphone, then blow gently.';
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
      if (attempt !== current) return;
      const mic = await navigator.mediaDevices.getUserMedia({audio:true});
      if (attempt !== current) { mic.getTracks().forEach(track => track.stop()); return; }
      stream = mic;
      const meter = audio.createAnalyser();
      audio.createMediaStreamSource(mic).connect(meter);
      const data = new Uint8Array(meter.fftSize);
      let sustained = 0;
      hint.textContent = 'Make your wish and blow toward the microphone.';
      function listen() {
        meter.getByteTimeDomainData(data);
        let sum = 0;
        for (const sample of data) sum += ((sample - 128) / 128) ** 2;
        sustained = Math.sqrt(sum / data.length) > .06 ? sustained+1 : 0;
        if (sustained >= 5) { blow.click(); return; }
        frame = requestAnimationFrame(listen);
      }
      listen();
      timeout = setTimeout(() => { end(); hint.textContent = 'Try the microphone again or tap the candle button.'; },12000);
    } catch {
      if (current !== attempt) return;
      end(); hint.textContent = 'You can still make your wish with the candle button.';
    }
  };
})();
