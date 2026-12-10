(() => {
  const cake = document.querySelector('.cake');
  const micButton = document.querySelector('#mic-button');
  const tapButton = document.querySelector('#tap-button');
  const status = document.querySelector('#mic-status');
  const afterWish = document.querySelector('#after-wish');
  let finished = false;
  let audioContext;
  let stream;
  let frame;

  function celebrate() {
    if (finished) return;
    finished = true;
    cake.classList.add('blown');
    status.textContent = 'Wish made! ✨';
    micButton.disabled = true;
    tapButton.disabled = true;
    stopListening();
    launchConfetti();
    window.setTimeout(() => {
      afterWish.hidden = false;
      afterWish.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 550);
  }

  function stopListening() {
    if (frame) cancelAnimationFrame(frame);
    frame = undefined;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = undefined;
    if (audioContext && audioContext.state !== 'closed') audioContext.close();
    audioContext = undefined;
    micButton.textContent = '🎙 Try blowing';
  }

  async function startListening() {
    if (finished) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = 'Microphone access is unavailable here. Tap “Tap to blow” instead.';
      return;
    }
    micButton.disabled = true;
    status.textContent = 'Waiting for microphone permission…';
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      let loudFrames = 0;
      status.textContent = 'Microphone on. Give the candles a good blow!';
      micButton.textContent = '🎙 Listening…';
      micButton.disabled = false;
      const listen = () => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) {
          const normalized = (sample - 128) / 128;
          sum += normalized * normalized;
        }
        const volume = Math.sqrt(sum / samples.length);
        loudFrames = volume > 0.19 ? loudFrames + 1 : 0;
        if (loudFrames >= 5) {
          celebrate();
          return;
        }
        frame = requestAnimationFrame(listen);
      };
      frame = requestAnimationFrame(listen);
    } catch (error) {
      stopListening();
      micButton.disabled = false;
      status.textContent = error?.name === 'NotAllowedError'
        ? 'No problem if you’d rather not use a microphone. Tap “Tap to blow” instead.'
        : 'Couldn’t start the microphone. Tap “Tap to blow” instead.';
    }
  }

  function launchConfetti() {
    const canvas = document.querySelector('#confetti');
    const ctx = canvas.getContext('2d');
    const scale = window.devicePixelRatio || 1;
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
    ctx.scale(scale, scale);
    const colors = ['#d96f77', '#e6b35f', '#9bbd9d', '#b6a2d0', '#f4aaa2'];
    const pieces = Array.from({ length: 130 }, () => ({
      x: Math.random() * innerWidth,
      y: -20 - Math.random() * innerHeight * .35,
      size: 4 + Math.random() * 7,
      speed: 2 + Math.random() * 4,
      drift: (Math.random() - .5) * 2.4,
      spin: Math.random() * Math.PI,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    const start = performance.now();
    const draw = now => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      const elapsed = now - start;
      pieces.forEach(piece => {
        piece.y += piece.speed;
        piece.x += piece.drift;
        piece.spin += .08;
        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.spin);
        ctx.fillStyle = piece.color;
        ctx.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * .65);
        ctx.restore();
      });
      if (elapsed < 2600) requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    requestAnimationFrame(draw);
  }

  window.addEventListener('birthday:final-reveal', launchConfetti);

  micButton.addEventListener('click', startListening);
  tapButton.addEventListener('click', celebrate);
  window.addEventListener('pagehide', stopListening);
})();
