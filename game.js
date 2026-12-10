(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const $ = id => document.getElementById(id);

  const healthLabel = $("health");
  const staminaLabel = $("stamina");
  const photosLabel = $("photos");
  const message = $("message");
  const gameOver = $("gameOver");
  const resultTitle = $("resultTitle");
  const resultText = $("resultText");
  const joystick = $("joystick");
  const stick = $("stick");
  const sprintBtn = $("sprintBtn");
  const flashlightBtn = $("flashlightBtn");

  const WORLD = { width: 1600, height: 1100 };
  let viewW = 0, viewH = 0;
  let lastTime = 0;
  let gameEnded = false;
  let flashlightOn = true;
  let sprintHeld = false;
  let joystickPointer = null;
  let joystickVector = { x: 0, y: 0 };
  let camera = { x: 0, y: 0 };
  const keys = Object.create(null);

  const initialBuildings = [
    { x: 300, y: 430, w: 220, h: 145 },
    { x: 850, y: 150, w: 250, h: 150 },
    { x: 1150, y: 650, w: 230, h: 170 },
    { x: 500, y: 780, w: 190, h: 130 }
  ];

  let buildings = [];
  let photos = [];
  let player, enemy;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    viewW = rect.width;
    viewH = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resize);
  resize();

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const countPhotos = () => photos.filter(p => p.collected).length;

  function resetGame() {
    player = {
      x: 180, y: 180, radius: 15,
      health: 100, stamina: 100, speed: 145
    };

    enemy = { x: 1350, y: 850, radius: 19, speed: 73 };

    photos = [
      { x: 420, y: 250, collected: false },
      { x: 1080, y: 330, collected: false },
      { x: 850, y: 900, collected: false }
    ];

    buildings = initialBuildings.map(b => ({ ...b }));
    gameEnded = false;
    flashlightOn = true;
    sprintHeld = false;
    joystickVector = { x: 0, y: 0 };
    gameOver.classList.add("hidden");
    flashlightBtn.textContent = "LIGHT: ON";
    stick.style.left = "50%";
    stick.style.top = "50%";
    healthLabel.textContent = "100";
    staminaLabel.textContent = "100";
    photosLabel.textContent = "0";
    showMessage("Find the three missing photographs.");
  }

  function showMessage(text) {
    message.textContent = text;
  }

  function updateHUD() {
    healthLabel.textContent = Math.ceil(player.health);
    staminaLabel.textContent = Math.ceil(player.stamina);
    photosLabel.textContent = countPhotos();
  }

  function endGame(won) {
    if (gameEnded) return;
    gameEnded = true;
    sprintHeld = false;
    gameOver.classList.remove("hidden");

    if (won) {
      resultTitle.textContent = "INVESTIGATION COMPLETE";
      resultText.textContent =
        "RAVANA recovered all three photographs. But something is still watching.";
    } else {
      resultTitle.textContent = "YOU WERE FOUND";
      resultText.textContent =
        "The presence caught RAVANA in the abandoned village.";
    }
  }

  function collidesWithBuilding(x, y, radius) {
    return buildings.some(b =>
      x + radius > b.x && x - radius < b.x + b.w &&
      y + radius > b.y && y - radius < b.y + b.h
    );
  }

  function movePlayer(dx, dy) {
    const nx = clamp(player.x + dx, player.radius, WORLD.width - player.radius);
    const ny = clamp(player.y + dy, player.radius, WORLD.height - player.radius);

    if (!collidesWithBuilding(nx, player.y, player.radius)) player.x = nx;
    if (!collidesWithBuilding(player.x, ny, player.radius)) player.y = ny;
  }

  function getInput() {
    let x = joystickVector.x;
    let y = joystickVector.y;

    if (keys.ArrowLeft || keys.a) x -= 1;
    if (keys.ArrowRight || keys.d) x += 1;
    if (keys.ArrowUp || keys.w) y -= 1;
    if (keys.ArrowDown || keys.s) y += 1;

    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  function update(dt) {
    if (gameEnded) return;

    const input = getInput();
    const moving = Math.hypot(input.x, input.y) > 0.05;
    const sprinting = sprintHeld && moving && player.stamina > 0;
    let speed = player.speed;

    if (sprinting) {
      speed *= 1.65;
      player.stamina = Math.max(0, player.stamina - 30 * dt);
    } else {
      player.stamina = Math.min(100, player.stamina + 17 * dt);
    }

    movePlayer(input.x * speed * dt, input.y * speed * dt);

    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const enemyDistance = Math.hypot(dx, dy) || 1;
    const chaseSpeed = enemy.speed + countPhotos() * 5;

    enemy.x = clamp(
      enemy.x + dx / enemyDistance * chaseSpeed * dt,
      enemy.radius, WORLD.width - enemy.radius
    );
    enemy.y = clamp(
      enemy.y + dy / enemyDistance * chaseSpeed * dt,
      enemy.radius, WORLD.height - enemy.radius
    );

    if (enemyDistance < player.radius + enemy.radius + 3) {
      player.health = Math.max(0, player.health - 28 * dt);
      if (player.health <= 0) endGame(false);
    }

    for (const photo of photos) {
      if (!photo.collected && dist(player, photo) < 34) {
        photo.collected = true;
        const total = countPhotos();
        showMessage(total === 3
          ? "All photographs recovered."
          : `Photograph recovered: ${total}/3`);
        if (total === 3) endGame(true);
      }
    }

    camera.x = clamp(player.x - viewW / 2, 0, WORLD.width - viewW);
    camera.y = clamp(player.y - viewH / 2, 0, WORLD.height - viewH);
    updateHUD();
    }
    function drawWorld() {
    ctx.fillStyle = "#18211d";
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    ctx.strokeStyle = "rgba(180,190,160,0.055)";
    ctx.lineWidth = 1;

    for (let x = 0; x < WORLD.width; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD.height);
      ctx.stroke();
    }

    for (let y = 0; y < WORLD.height; y += 70) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD.width, y);
      ctx.stroke();
    }

    ctx.fillStyle = "#343b32";
    ctx.fillRect(0, 590, WORLD.width, 85);
    ctx.fillRect(720, 0, 75, WORLD.height);

    for (const b of buildings) {
      ctx.fillStyle = "#34312b";
      ctx.fillRect(b.x, b.y, b.w, b.h);

      ctx.fillStyle = "#51483b";
      ctx.fillRect(b.x + 8, b.y + 8, b.w - 16, 18);

      ctx.strokeStyle = "#82735c";
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      ctx.fillStyle = "#171b1a";
      ctx.fillRect(b.x + b.w / 2 - 14, b.y + b.h - 35, 28, 35);
    }

    for (const p of photos) {
      if (p.collected) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.15);

      ctx.fillStyle = "#d7d0b8";
      ctx.fillRect(-10, -13, 20, 26);

      ctx.fillStyle = "#333";
      ctx.fillRect(-7, -8, 14, 10);

      ctx.strokeStyle = "#fff2c8";
      ctx.strokeRect(-10, -13, 20, 26);

      ctx.restore();

      ctx.fillStyle = "rgba(245,220,150,.35)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#090909";
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b21e1e";
    ctx.fillRect(enemy.x - 7, enemy.y - 4, 4, 3);
    ctx.fillRect(enemy.x + 3, enemy.y - 4, 4, 3);

    ctx.fillStyle = "#101820";
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#9ba8a7";
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#202b31";
    ctx.fillRect(player.x - 6, player.y - 3, 12, 12);

    ctx.restore();

    ctx.fillStyle = flashlightOn
      ? "rgba(0,0,0,.72)"
      : "rgba(0,0,0,.91)";

    ctx.fillRect(0, 0, viewW, viewH);

    const px = player.x - camera.x;
    const py = player.y - camera.y;
    const radius = flashlightOn ? 190 : 75;

    const gradient = ctx.createRadialGradient(
      px, py, 15, px, py, radius
    );

    gradient.addColorStop(0, "rgba(0,0,0,0.95)");
    gradient.addColorStop(0.45, "rgba(0,0,0,0.35)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");

    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = "source-over";

    const vignette = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      Math.min(viewW, viewH) * 0.2,
      viewW / 2,
      viewH / 2,
      Math.max(viewW, viewH) * 0.75
    );

    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.55)");

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function frame(time) {
    const dt = Math.min(
      (time - (lastTime || time)) / 1000,
      0.05
    );

    lastTime = time;
    update(dt);
    drawWorld();

    requestAnimationFrame(frame);
  }

  function updateJoystick(event) {
    const rect = joystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const max = rect.width * 0.34;

    let dx = event.clientX - cx;
    let dy = event.clientY - cy;
    const length = Math.hypot(dx, dy);

    if (length > max) {
      dx = dx / length * max;
      dy = dy / length * max;
    }

    joystickVector = {
      x: dx / max,
      y: dy / max
    };

    stick.style.left = `calc(50% + ${dx}px)`;
    stick.style.top = `calc(50% + ${dy}px)`;
  }

  joystick.addEventListener("pointerdown", event => {
    event.preventDefault();
    joystickPointer = event.pointerId;
    joystick.setPointerCapture(event.pointerId);
    updateJoystick(event);
  });

  joystick.addEventListener("pointermove", event => {
    if (event.pointerId === joystickPointer) {
      updateJoystick(event);
    }
  });

  function releaseJoystick(event) {
    if (event.pointerId !== joystickPointer) return;

    joystickPointer = null;
    joystickVector = { x: 0, y: 0 };
    stick.style.left = "50%";
    stick.style.top = "50%";
  }

  joystick.addEventListener("pointerup", releaseJoystick);
  joystick.addEventListener("pointercancel", releaseJoystick);

  sprintBtn.addEventListener("pointerdown", event => {
    event.preventDefault();
    sprintHeld = true;
    sprintBtn.setPointerCapture(event.pointerId);
  });

  sprintBtn.addEventListener("pointerup", () => {
    sprintHeld = false;
  });

  sprintBtn.addEventListener("pointercancel", () => {
    sprintHeld = false;
  });

  sprintBtn.addEventListener("lostpointercapture", () => {
    sprintHeld = false;
  });

  flashlightBtn.addEventListener("click", () => {
    flashlightOn = !flashlightOn;
    flashlightBtn.textContent = flashlightOn
      ? "LIGHT: ON"
      : "LIGHT: OFF";
  });

  $("restartBtn").addEventListener("click", resetGame);

  window.addEventListener("keydown", event => {
    keys[event.key] = true;

    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]
        .includes(event.key)
    ) {
      event.preventDefault();
    }
  });

  window.addEventListener("keyup", event => {
    keys[event.key] = false;
  });

  window.addEventListener("blur", () => {
    sprintHeld = false;
    Object.keys(keys).forEach(k => {
      keys[k] = false;
    });
  });

  resetGame();
  requestAnimationFrame(frame);
})();
