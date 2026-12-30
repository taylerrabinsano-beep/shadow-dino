(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas?.getContext('2d');
  const stage = document.getElementById('stage');
  const overlay = document.getElementById('overlay');
  const title = document.getElementById('overlay-title');
  const message = document.getElementById('overlay-text');
  const scoreNode = document.getElementById('score');
  const bestNode = document.getElementById('best');
  const startButton = document.getElementById('start');

  if (!canvas || !ctx || !stage || !overlay || !title || !message || !scoreNode || !bestNode || !startButton) {
    console.error('[DINO] Faltan elementos requeridos en index.html.');
    return;
  }

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const GROUND_Y = 244;
  const RECORD_KEY = 'shadow-dino-best-v1';

  function readBest() {
    try {
      const value = Number(localStorage.getItem(RECORD_KEY) || 0);
      return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    } catch {
      return 0;
    }
  }

  let best = readBest();
  let running = false;
  let score = 0;
  let speed = 6;
  let frame = 0;
  let obstacles = [];
  const dino = { x: 92, y: GROUND_Y - 42, w: 38, h: 42, vy: 0, grounded: true };
  bestNode.textContent = String(best);

  function reset() {
    score = 0;
    speed = 6;
    frame = 0;
    obstacles = [];
    dino.y = GROUND_Y - dino.h;
    dino.vy = 0;
    dino.grounded = true;
    scoreNode.textContent = '0';
    running = true;
    overlay.classList.add('hidden');
    requestAnimationFrame(loop);
  }

  function jump() {
    if (!running) {
      reset();
      return;
    }
    if (dino.grounded) {
      dino.vy = -13.5;
      dino.grounded = false;
    }
  }

  function endGame() {
    running = false;
    const finalScore = Math.floor(score);
    const isNewRecord = finalScore > best;

    if (isNewRecord) {
      best = finalScore;
      bestNode.textContent = String(best);
      try {
        localStorage.setItem(RECORD_KEY, String(best));
      } catch (error) {
        console.warn('[DINO] No se pudo guardar el récord local.', error);
      }
    }

    title.textContent = '¡Fin de la carrera!';
    const recordMessage = isNewRecord
      ? '¡Nuevo récord!'
      : '¿Puedes superar tu récord?';
    message.textContent = `Hiciste ${finalScore} puntos. ${recordMessage}`;
    startButton.textContent = 'JUGAR OTRA VEZ';
    overlay.classList.remove('hidden');
  }

  function drawRect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function drawDino() {
    const { x, y } = dino;
    ctx.fillStyle = '#b7f36b';
    ctx.fillRect(x + 5, y + 13, 23, 25);
    ctx.fillRect(x + 19, y + 2, 17, 18);
    ctx.fillRect(x, y + 23, 11, 7);
    ctx.fillStyle = '#0d1727';
    ctx.fillRect(x + 29, y + 7, 3, 3);

    const legFrame = Math.floor(frame / 7) % 2;
    ctx.fillStyle = '#b7f36b';
    ctx.fillRect(x + 9, y + 35, 7, legFrame ? 7 : 11);
    ctx.fillRect(x + 23, y + 35, 7, legFrame ? 11 : 7);
  }

  function draw() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#0d1727');
    sky.addColorStop(1, '#17263a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = '#273951';
    for (let i = 0; i < 3; i += 1) {
      const cloudX = ((i * 330 - frame * 0.35) % (WIDTH + 100) + WIDTH + 100) % (WIDTH + 100) - 40;
      const cloudY = 62 + (i % 2) * 35;
      ctx.beginPath();
      ctx.arc(cloudX, cloudY, 18, 0, Math.PI * 2);
      ctx.arc(cloudX + 20, cloudY + 1, 24, 0, Math.PI * 2);
      ctx.arc(cloudX + 43, cloudY + 2, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    drawRect(0, GROUND_Y, WIDTH, 2, '#71809b');
    for (let i = 0; i < 16; i += 1) {
      const groundMarkX = (i * 75 - frame * speed * 0.8) % (WIDTH + 20);
      drawRect(groundMarkX, GROUND_Y + 15, 25, 2, '#34445b');
    }

    drawDino();
    for (const obstacle of obstacles) {
      ctx.fillStyle = '#62d7e8';
      ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);
      ctx.fillRect(obstacle.x - 5, obstacle.y + obstacle.h * 0.42, 7, 6);
      ctx.fillRect(obstacle.x + obstacle.w - 2, obstacle.y + obstacle.h * 0.25, 7, 6);
      ctx.fillStyle = '#c3f4fb';
      ctx.fillRect(obstacle.x + 5, obstacle.y + 5, 3, 4);
    }
  }

  function loop() {
    if (!running) return;

    frame += 1;
    score += 0.12;
    speed = Math.min(11, 6 + score / 130);
    scoreNode.textContent = String(Math.floor(score));

    dino.vy += 0.62;
    dino.y += dino.vy;
    if (dino.y >= GROUND_Y - dino.h) {
      dino.y = GROUND_Y - dino.h;
      dino.vy = 0;
      dino.grounded = true;
    }

    const obstacleInterval = Math.max(43, Math.floor(94 - score / 8));
    if (frame % obstacleInterval === 0) {
      const height = 28 + Math.random() * 25;
      obstacles.push({ x: WIDTH + 10, y: GROUND_Y - height, w: 20 + Math.random() * 9, h: height });
    }

    for (const obstacle of obstacles) obstacle.x -= speed;
    obstacles = obstacles.filter((obstacle) => obstacle.x + obstacle.w > 0);

    const collided = obstacles.some((obstacle) =>
      dino.x + 31 > obstacle.x + 3 &&
      dino.x + 7 < obstacle.x + obstacle.w - 3 &&
      dino.y + dino.h > obstacle.y + 3
    );

    if (collided) {
      draw();
      endGame();
      return;
    }

    draw();
    requestAnimationFrame(loop);
  }

  startButton.addEventListener('click', (event) => {
    event.stopPropagation();
    reset();
  });
  stage.addEventListener('pointerdown', jump);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'ArrowUp') {
      event.preventDefault();
      jump();
    }
    if (event.code === 'Enter' && !running) reset();
  });

  draw();
})();
