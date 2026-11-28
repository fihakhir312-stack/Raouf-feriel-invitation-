/* Raouf & Feriel — personalised invitation settings */
const INVITATION = {
  partnerOne: "Raouf",
  partnerTwo: "Feriel",
  date: "Jeudi 24 décembre 2026",
  time: "15h00 – 20h00",
  venue: "Salle de Dîner El Mouncef",
  address: "N1, Gué de Constantine, Alger, Algérie",
  mapUrl: "https://maps.app.goo.gl/e3GsgKrofQWpWDhR7",
  // No contact number was provided. This opens WhatsApp with a prepared message;
  // the guest can then choose the recipient. Replace with https://wa.me/<number>?text=... when available.
  rsvpUrl: "https://wa.me/?text=" + encodeURIComponent("Bonjour, je souhaite confirmer ma présence au mariage de Raouf et Feriel, le 24 décembre 2026, de 15h00 à 20h00. Félicitations !"),
  pageTitle: "Raouf & Feriel — Invitation au mariage"
};

const $ = (id) => document.getElementById(id);
const revealScreen = $("revealScreen");
const invitationScreen = $("invitationScreen");
const glitterField = $("glitterField");
const micButton = $("micButton");
const tapButton = $("tapButton");
const skipReveal = $("skipReveal");
const micStatus = $("micStatus");
let audioContext = null;
let analyser = null;
let microphoneStream = null;
let micFrame = null;
let loudSince = 0;
let revealed = false;

function applyInvitationDetails() {
  $("partnerOne").textContent = INVITATION.partnerOne;
  $("partnerTwo").textContent = INVITATION.partnerTwo;
  $("eventDate").textContent = INVITATION.date;
  $("eventTime").textContent = INVITATION.time;
  $("venueName").textContent = INVITATION.venue;
  $("venueAddress").textContent = INVITATION.address;
  document.title = INVITATION.pageTitle;
  $("mapLink").href = INVITATION.mapUrl;
  $("rsvpLink").href = INVITATION.rsvpUrl;
}

function createGlitter(count = 260) {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("i");
    dot.className = "glitter-particle" + (Math.random() > 0.88 ? " large" : "");
    const size = Math.random() > 0.9 ? 4 + Math.random() * 4 : 1 + Math.random() * 2.8;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.top = `${Math.random() * 100}%`;
    dot.style.setProperty("--duration", `${2.2 + Math.random() * 4.8}s`);
    dot.style.setProperty("--delay", `${-Math.random() * 7}s`);
    fragment.appendChild(dot);
  }
  glitterField.appendChild(fragment);
}

function stopMicrophone() {
  if (micFrame) cancelAnimationFrame(micFrame);
  micFrame = null;
  if (microphoneStream) microphoneStream.getTracks().forEach(track => track.stop());
  microphoneStream = null;
  analyser = null;
  if (audioContext && audioContext.state !== "closed") audioContext.close().catch(() => {});
  audioContext = null;
}

function revealInvitation() {
  if (revealed) return;
  revealed = true;
  stopMicrophone();
  revealScreen.classList.add("revealed");
  invitationScreen.classList.add("visible");
  invitationScreen.setAttribute("aria-hidden", "false");
  window.setTimeout(() => { revealScreen.style.display = "none"; }, 1500);
}

async function enableMicrophone() {
  if (!navigator.mediaDevices?.getUserMedia) {
    micStatus.textContent = "Microphone indisponible ici. Touchez simplement le bouton de révélation. · الميكروفون غير متاح، اضغطوا للكشف.";
    return;
  }
  micButton.disabled = true;
  micButton.textContent = "Écoute en cours… · جارٍ الاستماع…";
  micStatus.textContent = "Autorisez le microphone, puis soufflez doucement près du téléphone. · اسمحوا باستخدام الميكروفون ثم انفخوا بلطف قرب الهاتف.";
  try {
    microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error("Audio analysis is not supported by this browser.");
    audioContext = new AudioCtx();
    await audioContext.resume();
    const source = audioContext.createMediaStreamSource(microphoneStream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    micButton.textContent = "Soufflez pour révéler · انفخوا للكشف";
    micStatus.textContent = "Écoute locale uniquement, aucun enregistrement. Vous pouvez aussi toucher l'écran. · الصوت يُحلّل محلياً دون تسجيل.";
    const listen = () => {
      if (!analyser || revealed) return;
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i++) {
        const value = (samples[i] - 128) / 128;
        sum += value * value;
      }
      const rms = Math.sqrt(sum / samples.length);
      // Approximate sound-level detection; the phone microphone cannot reliably identify airflow itself.
      if (rms > 0.075) {
        if (!loudSince) loudSince = performance.now();
        if (performance.now() - loudSince > 220) { revealInvitation(); return; }
      } else {
        loudSince = 0;
      }
      micFrame = requestAnimationFrame(listen);
    };
    listen();
  } catch (error) {
    stopMicrophone();
    micButton.disabled = false;
    micButton.textContent = "Réessayer · إعادة المحاولة";
    micStatus.textContent = "Autorisation micro indisponible. Touchez le bouton ci-dessous pour révéler l'invitation. · يمكنكم الضغط للكشف عن الدعوة.";
  }
}

function replay() {
  stopMicrophone();
  revealed = false;
  loudSince = 0;
  invitationScreen.classList.remove("visible");
  invitationScreen.setAttribute("aria-hidden", "true");
  revealScreen.style.display = "grid";
  revealScreen.classList.remove("revealed");
  micButton.disabled = false;
  micButton.innerHTML = '<span class="mic-icon">◉</span> Activer le microphone · تفعيل الميكروفون';
  micStatus.textContent = "Le microphone détecte uniquement le son, sans enregistrement ni envoi. · يُستخدم الميكروفون لاكتشاف الصوت فقط دون تسجيل أو إرسال.";
}

createGlitter();
applyInvitationDetails();
micButton.addEventListener("click", enableMicrophone);
tapButton.addEventListener("click", revealInvitation);
skipReveal.addEventListener("click", revealInvitation);
$("replayButton").addEventListener("click", replay);
