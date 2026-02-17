const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
canvas.width = 360;
canvas.height = 270;
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("status");
const timerText = document.getElementById("timer");

video.setAttribute("autoplay", true);
video.setAttribute("playsinline", true);
video.muted = true;

let focused = false;
let seconds = 0;

// Timer
setInterval(() => {
  if (focused) {
    seconds++;
    const m = String(Math.floor(seconds / 60)).padStart(2, "0");
    const s = String(seconds % 60).padStart(2, "0");
    timerText.innerText = `${m}:${s}`;
  }
}, 1000);

// FORCE laptop webcam, ignore phone
navigator.mediaDevices.enumerateDevices().then(devices => {
  const cams = devices.filter(d => d.kind === "videoinput");
  const laptopCam = cams.find(d =>
    !d.label.toLowerCase().includes("realme") &&
    !d.label.toLowerCase().includes("phone")
  );

  return navigator.mediaDevices.getUserMedia({
    video: laptopCam ? { deviceId: laptopCam.deviceId } : true
  });
}).then(stream => {
  video.srcObject = stream;
}).catch(err => {
  alert("Camera error: " + err.message);
});

// MediaPipe
const faceMesh = new FaceMesh({
  locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}`
});

faceMesh.setOptions({
  maxNumFaces: 1,
  refineLandmarks: true,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

faceMesh.onResults(results => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  if (results.multiFaceLandmarks) {
    focused = true;
    statusText.innerText = "FOCUSED";
  } else {
    focused = false;
    statusText.innerText = "READY – Look at the camera";
  }
});

// Run detection loop
async function detect() {
  await faceMesh.send({ image: video });
  requestAnimationFrame(detect);
}

video.onloadeddata = () => {
  detect();
};