(() => {
  let audio;
  const toggle = document.querySelector('#sound-toggle');
  function unlock() {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if(audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {}
  }
  function rustle(seconds, pitch, volume) {
    if (!audio || audio.state !== 'running' || toggle.getAttribute('aria-pressed') !== 'true') return;
    const n = Math.floor(audio.sampleRate * seconds);
    const sample = audio.createBuffer(1,n,audio.sampleRate);
    const data = sample.getChannelData(0);
    for(let i=0;i<n;i++) data[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n)**2;
    const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain();
    filter.type='lowpass'; filter.frequency.setValueAtTime(pitch,audio.currentTime);
    filter.frequency.exponentialRampToValueAtTime(pitch/3,audio.currentTime+seconds);
    gain.gain.value=volume; source.buffer=sample;
    source.connect(filter).connect(gain).connect(audio.destination); source.start();
  }
  document.addEventListener('click',unlock,{capture:true,once:true});
  toggle.onclick=() => {
    const on=toggle.getAttribute('aria-pressed')!=='true';
    toggle.setAttribute('aria-pressed',String(on)); toggle.textContent='Sound effects '+(on?'on':'off');
  };
  document.querySelector('#mirror').addEventListener('playing',()=>rustle(.65,4600,.15));
  document.querySelector('#blow').addEventListener('click',()=>{if(document.querySelector('.candle.out')) rustle(.38,3100,.24)});
})();
