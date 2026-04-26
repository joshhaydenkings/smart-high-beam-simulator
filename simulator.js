const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

const controls = {
  scenario: document.getElementById("scenarioSelect"),
  speed: document.getElementById("speed"),
  ambient: document.getElementById("ambient"),
  curve: document.getElementById("curve"),
  hill: document.getElementById("hill"),
  rain: document.getElementById("rain"),
  fog: document.getElementById("fog"),
  dirt: document.getElementById("dirt"),
  autoWipers: document.getElementById("autoWipers"),
  oncoming: document.getElementById("oncoming"),
  lead: document.getElementById("lead"),
  pedestrians: document.getElementById("pedestrians"),
  streetlights: document.getElementById("streetlights"),
  hold: document.getElementById("hold"),
  range: document.getElementById("range"),
  sensitivity: document.getElementById("sensitivity")
};

const outputs = {
  speed: document.getElementById("speedOut"),
  ambient: document.getElementById("ambientOut"),
  curve: document.getElementById("curveOut"),
  hill: document.getElementById("hillOut"),
  rain: document.getElementById("rainOut"),
  fog: document.getElementById("fogOut"),
  dirt: document.getElementById("dirtOut"),
  oncoming: document.getElementById("oncomingOut"),
  lead: document.getElementById("leadOut"),
  pedestrians: document.getElementById("pedOut"),
  streetlights: document.getElementById("lightsOut"),
  hold: document.getElementById("holdOut"),
  range: document.getElementById("rangeOut"),
  sensitivity: document.getElementById("sensitivityOut")
};

const ui = {
  playPause: document.getElementById("playPause"),
  reset: document.getElementById("reset"),
  beamState: document.getElementById("beamState"),
  reasonState: document.getElementById("reasonState"),
  hudSpeed: document.getElementById("hudSpeed"),
  hudAmbient: document.getElementById("hudAmbient"),
  hudVisibility: document.getElementById("hudVisibility"),
  hudDecision: document.getElementById("hudDecision"),
  beamMeter: document.getElementById("beamMeter"),
  glareMeter: document.getElementById("glareMeter"),
  confidenceMeter: document.getElementById("confidenceMeter"),
  nearestVehicle: document.getElementById("nearestVehicle"),
  cameraState: document.getElementById("cameraState"),
  reactionState: document.getElementById("reactionState"),
  failsafeState: document.getElementById("failsafeState"),
  clearLog: document.getElementById("clearLog"),
  eventLog: document.getElementById("eventLog"),
  modeButtons: [...document.querySelectorAll(".segmented button")]
};

const scenarios = {
  rural: { speed: 82, ambient: 5, curve: 8, hill: 0, rain: 0, fog: 0, dirt: 0, oncoming: 0, lead: 0, pedestrians: 0, streetlights: 0 },
  oncoming: { speed: 78, ambient: 8, curve: 5, hill: 0, rain: 0, fog: 0, dirt: 0, oncoming: 3, lead: 0, pedestrians: 0, streetlights: 0 },
  follow: { speed: 68, ambient: 7, curve: 0, hill: 0, rain: 0, fog: 0, dirt: 0, oncoming: 0, lead: 2, pedestrians: 0, streetlights: 0 },
  urban: { speed: 45, ambient: 75, curve: 10, hill: 0, rain: 8, fog: 0, dirt: 0, oncoming: 2, lead: 2, pedestrians: 2, streetlights: 90 },
  fog: { speed: 62, ambient: 10, curve: 0, hill: 0, rain: 68, fog: 76, dirt: 15, oncoming: 1, lead: 1, pedestrians: 0, streetlights: 10 },
  curve: { speed: 74, ambient: 6, curve: 82, hill: 0, rain: 0, fog: 0, dirt: 0, oncoming: 1, lead: 0, pedestrians: 0, streetlights: 0 },
  crest: { speed: 80, ambient: 4, curve: 0, hill: 86, rain: 0, fog: 0, dirt: 0, oncoming: 1, lead: 0, pedestrians: 0, streetlights: 0 },
  pedestrian: { speed: 52, ambient: 10, curve: 0, hill: 0, rain: 10, fog: 0, dirt: 0, oncoming: 0, lead: 0, pedestrians: 3, streetlights: 18 },
  sensorFault: { speed: 72, ambient: 7, curve: 20, hill: 0, rain: 35, fog: 20, dirt: 84, oncoming: 1, lead: 1, pedestrians: 1, streetlights: 0 }
};

const state = {
  time: 0,
  lastFrame: performance.now(),
  running: true,
  mode: "auto",
  beam: "high",
  beamPower: 100,
  lowHold: 0,
  lastReason: "",
  objects: [],
  logTimer: 0,
  detections: [],
  immediateDim: false
};

function number(id) {
  return Number(controls[id].value);
}

function model() {
  const weatherPenalty = number("rain") * 0.28 + number("fog") * 0.52 + number("dirt") * 0.35;
  const visibility = Math.max(8, 100 - weatherPenalty);
  const confidence = Math.max(5, 100 - number("fog") * 0.38 - number("dirt") * 0.62 - number("rain") * 0.16);
  return {
    speed: number("speed"),
    ambient: number("ambient"),
    curve: number("curve"),
    hill: number("hill"),
    rain: number("rain"),
    fog: number("fog"),
    dirt: number("dirt"),
    oncoming: number("oncoming"),
    lead: number("lead"),
    pedestrians: number("pedestrians"),
    streetlights: number("streetlights"),
    hold: number("hold"),
    range: number("range"),
    sensitivity: number("sensitivity"),
    visibility,
    confidence,
    wipers: controls.autoWipers.checked
  };
}

function applyScenario(name) {
  const preset = scenarios[name];
  Object.keys(preset).forEach((key) => {
    controls[key].value = preset[key];
  });
  syncOutputs();
  seedObjects();
  logEvent("Scenario", controls.scenario.options[controls.scenario.selectedIndex].text);
}

function seedObjects() {
  const m = model();
  state.objects = [];
  for (let i = 0; i < m.oncoming; i++) {
    state.objects.push({ type: "oncoming", lane: -1, z: 190 + i * 155, lateral: -0.34 - (i % 2) * 0.08, speed: 45 + i * 4 });
  }
  for (let i = 0; i < m.lead; i++) {
    state.objects.push({ type: "lead", lane: 1, z: 120 + i * 185, lateral: 0.25 + (i % 2) * 0.08, speed: 28 + i * 3 });
  }
  for (let i = 0; i < m.pedestrians; i++) {
    state.objects.push({ type: "pedestrian", lane: 0, z: 95 + i * 130, lateral: i % 2 ? -0.55 : 0.55, speed: 3 });
  }
}

function syncOutputs() {
  Object.keys(outputs).forEach((key) => {
    const value = controls[key].type === "range" ? controls[key].value : "";
    outputs[key].textContent = key === "hold" ? Number(value).toFixed(1) : value;
  });
}

function logEvent(title, detail) {
  const item = document.createElement("li");
  item.innerHTML = `<strong>${title}</strong> ${detail}`;
  ui.eventLog.appendChild(item);
  while (ui.eventLog.children.length > 24) ui.eventLog.removeChild(ui.eventLog.firstChild);
}

function controllerDecision(m, dt) {
  if (state.mode === "manualHigh") return { beam: "high", power: 100, reason: "Manual override", glare: 0 };
  if (state.mode === "manualLow") return { beam: "low", power: 35, reason: "Manual override", glare: 0 };

  const effectiveRange = m.range * Math.max(0.32, m.visibility / 100);
  const cameraHealthy = m.confidence >= 42;
  const inFov = (obj) => Math.abs(obj.lateral) <= (obj.type === "oncoming" ? 0.68 : 0.82);
  const visibleObjects = state.objects.filter((obj) => obj.z <= effectiveRange && inFov(obj));
  const detectedVehicles = visibleObjects
    .filter((obj) => obj.type === "oncoming" || obj.type === "lead")
    .sort((a, b) => a.z - b.z);
  const detectedPedestrians = visibleObjects
    .filter((obj) => obj.type === "pedestrian" && obj.z < Math.min(180, effectiveRange))
    .sort((a, b) => a.z - b.z);

  const detected = state.objects
    .filter((obj) => obj.z < effectiveRange)
    .map((obj) => {
      const base = obj.type === "oncoming" ? 54 : obj.type === "lead" ? 42 : 34;
      const distanceFactor = Math.max(0, 1 - obj.z / m.range);
      const angleFactor = Math.max(0.18, 1 - Math.abs(obj.lateral) * 0.55);
      return { obj, risk: base * distanceFactor * angleFactor * (0.55 + m.sensitivity / 80) };
    });

  state.detections = [...detectedVehicles, ...detectedPedestrians].map((obj) => ({
    type: obj.type,
    z: obj.z,
    lateral: obj.lateral,
    confidence: Math.round(Math.min(99, m.confidence + Math.max(0, 35 - obj.z / 12)))
  }));

  const brightest = detected.reduce((max, item) => Math.max(max, item.risk), 0);
  const urbanRisk = m.ambient > 45 || m.streetlights > 58 ? 52 : 0;
  const weatherRisk = (m.fog > 58 || (m.rain > 72 && m.wipers)) ? 46 : 0;
  const faultRisk = m.confidence < 40 ? 66 : 0;
  const geometryRisk = Math.max(m.curve > 72 ? 35 : 0, m.hill > 76 ? 38 : 0);
  const slowRisk = m.speed < 28 ? 28 : 0;
  const glare = Math.min(100, brightest + urbanRisk + weatherRisk + faultRisk + geometryRisk + slowRisk);

  const immediateVehicle = cameraHealthy && detectedVehicles.length > 0;
  const vulnerableRoadUser = cameraHealthy && detectedPedestrians.length > 0;
  const shouldDim = immediateVehicle || vulnerableRoadUser || glare > 44;
  if (shouldDim) {
    state.lowHold = Math.max(state.lowHold, m.hold);
  } else {
    state.lowHold = Math.max(0, state.lowHold - dt);
  }

  let reason = "Road clear";
  if (faultRisk) reason = "Fail-safe: low sensor confidence";
  else if (immediateVehicle) {
    const nearest = detectedVehicles[0];
    reason = nearest.type === "oncoming" ? `Oncoming vehicle ${Math.round(nearest.z)} m` : `Lead vehicle ${Math.round(nearest.z)} m`;
  } else if (vulnerableRoadUser) {
    reason = `Pedestrian ${Math.round(detectedPedestrians[0].z)} m`;
  } else if (brightest > 28) {
    const nearest = [...detected].sort((a, b) => b.risk - a.risk)[0].obj;
    reason = nearest.type === "oncoming" ? "Oncoming headlights detected" : nearest.type === "lead" ? "Tail lamps ahead" : "Pedestrian near beam";
  } else if (weatherRisk) reason = "Backscatter from weather";
  else if (urbanRisk) reason = "Urban lighting";
  else if (geometryRisk) reason = m.curve > m.hill ? "Blind curve" : "Hill crest";
  else if (slowRisk) reason = "Low speed";

  if (state.lowHold > 0) {
    state.immediateDim = immediateVehicle || vulnerableRoadUser;
    return {
      beam: "low",
      power: 28,
      reason,
      glare: Math.max(glare, immediateVehicle ? 88 : vulnerableRoadUser ? 64 : glare),
      nearest: detectedVehicles[0] || detectedPedestrians[0] || null,
      cameraHealthy,
      failSafe: faultRisk > 0,
      reactionMs: state.immediateDim ? Math.round(dt * 1000) : 0
    };
  }

  const adaptive = (m.curve > 25 || m.hill > 20 || m.streetlights > 20) && m.ambient < 40;
  state.immediateDim = false;
  return {
    beam: adaptive ? "adaptive" : "high",
    power: adaptive ? 74 : 100,
    reason,
    glare,
    nearest: null,
    cameraHealthy,
    failSafe: false,
    reactionMs: 0
  };
}

function updateObjects(m, dt) {
  const egoAdvance = (m.speed / 3.6) * dt;
  state.objects.forEach((obj) => {
    const relative = obj.type === "oncoming" ? egoAdvance + (obj.speed / 3.6) * dt : egoAdvance - (obj.speed / 3.6) * dt;
    obj.z -= relative;
    if (obj.type === "pedestrian") obj.lateral += Math.sin(state.time * 1.2 + obj.z) * 0.0008;
  });

  state.objects.forEach((obj) => {
    if (obj.z < 18) {
      obj.z = 520 + Math.random() * 260;
      obj.lateral = obj.type === "oncoming" ? -0.36 - Math.random() * 0.18 : obj.type === "lead" ? 0.22 + Math.random() * 0.22 : (Math.random() > 0.5 ? 0.56 : -0.56);
    }
  });

  const desired = { oncoming: m.oncoming, lead: m.lead, pedestrian: m.pedestrians };
  Object.entries(desired).forEach(([type, count]) => {
    const existing = state.objects.filter((obj) => obj.type === type);
    while (existing.length < count) {
      const obj = {
        type,
        lane: type === "oncoming" ? -1 : 1,
        z: 180 + Math.random() * 520,
        lateral: type === "oncoming" ? -0.42 : type === "lead" ? 0.32 : 0.54,
        speed: type === "pedestrian" ? 3 : 30 + Math.random() * 28
      };
      state.objects.push(obj);
      existing.push(obj);
    }
  });
  const seen = { oncoming: 0, lead: 0, pedestrian: 0 };
  state.objects = state.objects.filter((obj) => {
    seen[obj.type] += 1;
    return seen[obj.type] <= desired[obj.type];
  });
}

function roadPoint(z, m) {
  const depth = Math.max(0.01, z / 620);
  const y = canvas.height * (0.52 + 0.44 / (1 + z / 72));
  const curveOffset = Math.sin(depth * 2.3 + state.time * 0.22) * m.curve * 2.2;
  const hillOffset = -Math.sin(Math.min(1, depth) * Math.PI) * m.hill * 0.9;
  const x = canvas.width / 2 + curveOffset + hillOffset;
  const scale = 1 / (0.25 + z / 120);
  return { x, y, scale };
}

function project(obj, m) {
  const p = roadPoint(obj.z, m);
  const laneWidth = 175 * p.scale;
  return { x: p.x + obj.lateral * laneWidth * 2.7, y: p.y, scale: p.scale };
}

function drawBeam(m) {
  const beamLength = state.beam === "high" ? 0.18 : state.beam === "adaptive" ? 0.3 : 0.43;
  const alpha = state.beamPower / 180;
  const grad = ctx.createRadialGradient(canvas.width / 2, canvas.height * 0.94, 40, canvas.width / 2, canvas.height * 0.66, canvas.height * beamLength * 3.1);
  grad.addColorStop(0, `rgba(255, 221, 125, ${alpha})`);
  grad.addColorStop(0.42, `rgba(255, 221, 125, ${alpha * 0.34})`);
  grad.addColorStop(1, "rgba(255, 221, 125, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.35, canvas.height);
  ctx.quadraticCurveTo(canvas.width * 0.5, canvas.height * beamLength, canvas.width * 0.65, canvas.height);
  ctx.closePath();
  ctx.fill();

  if (state.beam === "adaptive") {
    ctx.fillStyle = "rgba(7, 16, 13, 0.34)";
    state.objects.filter((obj) => obj.type !== "pedestrian" && obj.z < 360).forEach((obj) => {
      const p = project(obj, m);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 15 * p.scale, 42 * p.scale, 110 * p.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function drawDetectionCone(m) {
  const reach = Math.min(620, m.range * Math.max(0.32, m.visibility / 100));
  const far = roadPoint(reach, m);
  const near = roadPoint(34, m);
  const farWidth = 430 * far.scale;
  const nearWidth = 900 * near.scale;
  ctx.save();
  ctx.fillStyle = "rgba(113, 196, 255, 0.07)";
  ctx.strokeStyle = "rgba(113, 196, 255, 0.38)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(near.x - nearWidth / 2, near.y);
  ctx.lineTo(far.x - farWidth / 2, far.y);
  ctx.lineTo(far.x + farWidth / 2, far.y);
  ctx.lineTo(near.x + nearWidth / 2, near.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(133, 199, 255, 0.9)";
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText(`camera range ${Math.round(reach)} m`, far.x + farWidth / 2 + 12, far.y + 5);
  ctx.restore();
}

function drawDetectionBoxes(m) {
  if (!state.detections.length) return;
  ctx.save();
  ctx.font = "12px system-ui, sans-serif";
  state.detections.forEach((detection) => {
    const p = project(detection, m);
    const w = detection.type === "pedestrian" ? 32 * p.scale : 82 * p.scale;
    const h = detection.type === "pedestrian" ? 72 * p.scale : 54 * p.scale;
    const color = detection.type === "oncoming" ? "#85c7ff" : detection.type === "lead" ? "#ff7b78" : "#6ee7a7";
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, 3 * p.scale);
    ctx.strokeRect(p.x - w / 2, p.y - h, w, h);
    ctx.fillStyle = "rgba(3, 8, 12, 0.82)";
    const label = `${detection.type} ${Math.round(detection.z)} m`;
    const labelWidth = ctx.measureText(label).width + 12;
    ctx.fillRect(p.x - labelWidth / 2, p.y - h - 24, labelWidth, 20);
    ctx.fillStyle = color;
    ctx.fillText(label, p.x - labelWidth / 2 + 6, p.y - h - 9);
  });
  ctx.restore();
}

function drawScene(m) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#020607");
  sky.addColorStop(0.48, "#07100f");
  sky.addColorStop(1, "#151714");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#090d0c";
  ctx.beginPath();
  ctx.moveTo(0, canvas.height * 0.52);
  ctx.lineTo(canvas.width, canvas.height * 0.52);
  ctx.lineTo(canvas.width, canvas.height);
  ctx.lineTo(0, canvas.height);
  ctx.closePath();
  ctx.fill();

  const segments = 24;
  for (let i = segments; i >= 0; i--) {
    const z = 25 + i * 28;
    const p = roadPoint(z, m);
    const width = 1120 * p.scale;
    const prev = roadPoint(z + 30, m);
    const prevWidth = 1120 * prev.scale;
    ctx.fillStyle = i % 2 ? "#202523" : "#1b201f";
    ctx.beginPath();
    ctx.moveTo(prev.x - prevWidth / 2, prev.y);
    ctx.lineTo(prev.x + prevWidth / 2, prev.y);
    ctx.lineTo(p.x + width / 2, p.y);
    ctx.lineTo(p.x - width / 2, p.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(238, 244, 239, 0.5)";
    ctx.lineWidth = Math.max(1, 5 * p.scale);
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(prev.x, prev.y);
      ctx.stroke();
    }
  }

  drawDetectionCone(m);
  drawBeam(m);
  drawStreetlights(m);
  drawObjects(m);
  drawDetectionBoxes(m);
  drawWeather(m);
}

function drawStreetlights(m) {
  if (m.streetlights <= 0) return;
  const count = Math.ceil(m.streetlights / 14);
  for (let i = 0; i < count; i++) {
    const z = 70 + i * 90 + (state.time * 18 % 90);
    const p = roadPoint(z, m);
    const side = i % 2 ? -1 : 1;
    const x = p.x + side * 380 * p.scale;
    const y = p.y - 210 * p.scale;
    ctx.strokeStyle = "rgba(190, 198, 190, 0.42)";
    ctx.lineWidth = Math.max(1, 5 * p.scale);
    ctx.beginPath();
    ctx.moveTo(x, p.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 90 * p.scale);
    glow.addColorStop(0, "rgba(255, 215, 128, 0.75)");
    glow.addColorStop(1, "rgba(255, 215, 128, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 90 * p.scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawObjects(m) {
  const sorted = [...state.objects].sort((a, b) => b.z - a.z);
  sorted.forEach((obj) => {
    const p = project(obj, m);
    if (p.y < canvas.height * 0.5 || p.y > canvas.height * 1.02) return;
    if (obj.type === "pedestrian") {
      ctx.fillStyle = "#d6e0d8";
      ctx.beginPath();
      ctx.arc(p.x, p.y - 54 * p.scale, 10 * p.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(p.x - 7 * p.scale, p.y - 46 * p.scale, 14 * p.scale, 38 * p.scale);
      return;
    }
    const w = 58 * p.scale;
    const h = 34 * p.scale;
    ctx.fillStyle = obj.type === "oncoming" ? "#202a30" : "#25282b";
    ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    const lampColor = obj.type === "oncoming" ? "rgba(245, 250, 255, 0.95)" : "rgba(255, 47, 45, 0.9)";
    ctx.fillStyle = lampColor;
    ctx.beginPath();
    ctx.arc(p.x - w * 0.25, p.y - h * 0.35, Math.max(2, 6 * p.scale), 0, Math.PI * 2);
    ctx.arc(p.x + w * 0.25, p.y - h * 0.35, Math.max(2, 6 * p.scale), 0, Math.PI * 2);
    ctx.fill();
    if (obj.type === "oncoming") {
      const glow = ctx.createRadialGradient(p.x, p.y - h * 0.3, 4, p.x, p.y - h * 0.3, 58 * p.scale);
      glow.addColorStop(0, "rgba(240, 248, 255, 0.42)");
      glow.addColorStop(1, "rgba(240, 248, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y - h * 0.3, 58 * p.scale, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawWeather(m) {
  if (m.fog > 0) {
    ctx.fillStyle = `rgba(196, 211, 207, ${m.fog / 230})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (m.rain > 0) {
    ctx.strokeStyle = `rgba(180, 210, 225, ${0.1 + m.rain / 250})`;
    ctx.lineWidth = 1;
    const drops = Math.floor(m.rain * 1.6);
    for (let i = 0; i < drops; i++) {
      const x = (i * 83 + state.time * 580) % canvas.width;
      const y = (i * 131 + state.time * 900) % canvas.height;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 14, y + 36);
      ctx.stroke();
    }
  }
  if (m.dirt > 0) {
    ctx.fillStyle = `rgba(116, 103, 78, ${m.dirt / 360})`;
    for (let i = 0; i < 26; i++) {
      const x = (i * 149) % canvas.width;
      const y = (i * 71) % canvas.height;
      ctx.beginPath();
      ctx.arc(x, y, 6 + (i % 5) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function updateUi(m, decision) {
  ui.beamState.className = `status-pill ${decision.beam}`;
  ui.beamState.textContent = decision.beam === "high" ? "High beam" : decision.beam === "low" ? "Low beam" : "Adaptive";
  ui.reasonState.textContent = decision.reason;
  ui.hudSpeed.textContent = `${Math.round(m.speed)} km/h`;
  ui.hudAmbient.textContent = `${Math.round(m.ambient)} lux`;
  ui.hudVisibility.textContent = `${Math.round(m.visibility)}%`;
  ui.hudDecision.textContent = decision.beam === "low" ? "DIM NOW" : `${state.lowHold.toFixed(1)} s`;
  ui.beamMeter.value = decision.power;
  ui.glareMeter.value = decision.glare;
  ui.confidenceMeter.value = m.confidence;
  ui.nearestVehicle.textContent = decision.nearest ? `${decision.nearest.type} ${Math.round(decision.nearest.z)} m` : "None";
  ui.cameraState.textContent = decision.cameraHealthy === false ? "Degraded" : "Nominal";
  ui.reactionState.textContent = decision.reactionMs ? `${decision.reactionMs} ms` : "0 ms";
  ui.failsafeState.textContent = decision.failSafe ? "Active low beam" : "Ready";

  if (decision.beam !== state.beam || decision.reason !== state.lastReason) {
    logEvent(ui.beamState.textContent, decision.reason);
    state.lastReason = decision.reason;
  }
  state.beam = decision.beam;
  state.beamPower = decision.beam === "low" ? decision.power : state.beamPower + (decision.power - state.beamPower) * 0.12;
}

function tick(now) {
  const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
  state.lastFrame = now;
  if (state.running) {
    state.time += dt;
    const m = model();
    updateObjects(m, dt);
    const decision = controllerDecision(m, dt);
    updateUi(m, decision);
    drawScene(m);
  }
  requestAnimationFrame(tick);
}

Object.keys(controls).forEach((key) => {
  const control = controls[key];
  control.addEventListener("input", () => {
    syncOutputs();
    if (["oncoming", "lead", "pedestrians"].includes(key)) seedObjects();
  });
});

controls.scenario.addEventListener("change", () => applyScenario(controls.scenario.value));

ui.modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    ui.modeButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    state.mode = button.dataset.mode;
    logEvent("Mode", button.textContent);
  });
});

ui.playPause.addEventListener("click", () => {
  state.running = !state.running;
  ui.playPause.textContent = state.running ? "||" : ">";
});

ui.reset.addEventListener("click", () => {
  state.time = 0;
  state.lowHold = 0;
  applyScenario(controls.scenario.value);
});

ui.clearLog.addEventListener("click", () => {
  ui.eventLog.innerHTML = "";
});

syncOutputs();
applyScenario("rural");
requestAnimationFrame(tick);
