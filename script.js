// ------- State -------
let minutes = 0, seconds = 0, milliseconds = 0;
let timer = null;
let isRunning = false;

// Sound state
let soundOn = true;
let audioCtx = null; // lazily created on first user gesture

// ------- Elements -------
const $ = id => document.getElementById(id);
const minutesEl = $("minutes");
const secondsEl = $("seconds");
const millisEl  = $("milliseconds");
const lapsEl    = $("laps");

$("startBtn").addEventListener("click", start);
$("pauseBtn").addEventListener("click", pause);
$("resetBtn").addEventListener("click", reset);
$("lapBtn").addEventListener("click", lap);
$("soundBtn").addEventListener("click", toggleSound);

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
  if (e.code === "Space") { e.preventDefault(); isRunning ? pause() : start(); }
  else if (e.key.toLowerCase() === "l") lap();
  else if (e.key.toLowerCase() === "r") reset();
  else if (e.key.toLowerCase() === "m") toggleSound();
});

// ------- Display -------
function updateDisplay(){
  minutesEl.textContent = String(minutes).padStart(2,"0");
  secondsEl.textContent = String(seconds).padStart(2,"0");
  millisEl.textContent  = String(milliseconds).padStart(2,"0");
}

// ------- Timer Logic -------
function start(){
  if (isRunning) return;
  isRunning = true;

  // create/resume audio context on user gesture
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();

  timer = setInterval(tick, 10); // ~100 Hz
}

function tick(){
  milliseconds++;
  if (milliseconds === 100){
    milliseconds = 0;
    seconds++;
    if (soundOn) playTick(); // play short tick each full second
  }
  if (seconds === 60){
    seconds = 0;
    minutes++;
  }
  updateDisplay();
}

function pause(){
  clearInterval(timer);
  isRunning = false;
}

function reset(){
  pause();
  minutes = seconds = milliseconds = 0;
  updateDisplay();
  lapsEl.innerHTML = "";
}

function lap(){
  if (!isRunning) return;
  const li = document.createElement("li");
  const idx = lapsEl.children.length + 1;
  const t = `${minutesEl.textContent}:${secondsEl.textContent}:${millisEl.textContent}`;

  const idxSpan = document.createElement("span");
  idxSpan.className = "idx";
  idxSpan.textContent = `#${idx}`;

  const timeSpan = document.createElement("span");
  timeSpan.className = "timeval";
  timeSpan.textContent = t;

  li.appendChild(idxSpan);
  li.appendChild(timeSpan);
  lapsEl.prepend(li);
}

// ------- Sound (Web Audio API) -------
// A short "tick" click: brief sine/square burst with a fast envelope
function playTick(){
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  // Tone: a click-ish tick
  osc.type = "square";
  osc.frequency.value = 1100; // Hz

  // Envelope: fast attack/decay
  const now = audioCtx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.35, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

  osc.connect(gain).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

function toggleSound(){
  soundOn = !soundOn;
  const btn = $("soundBtn");
  btn.setAttribute("aria-pressed", String(soundOn));
  btn.textContent = soundOn ? "🔊 Sound" : "🔇 Sound";
  // If user re-enables, ensure context is running
  if (soundOn && audioCtx && audioCtx.state === "suspended") audioCtx.resume();
}

// Init
updateDisplay();
