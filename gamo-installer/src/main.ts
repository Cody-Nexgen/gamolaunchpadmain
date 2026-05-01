
import { invoke } from "@tauri-apps/api/core";

// DOM Elements
const slides = document.querySelectorAll('.slide');
const installBtn = document.getElementById('install-btn') as HTMLButtonElement;
const progressContainer = document.getElementById('progress-container') as HTMLDivElement;
const progressFill = document.getElementById('progress-fill') as HTMLDivElement;
const statusText = document.getElementById('status-text') as HTMLDivElement;

// Slideshow Logic
let currentSlide = 0;
function nextSlide() {
  slides[currentSlide].classList.remove('active');
  currentSlide = (currentSlide + 1) % slides.length;
  slides[currentSlide].classList.add('active');
}
setInterval(nextSlide, 4000);

// Install Logic
installBtn.addEventListener('click', async () => {
  installBtn.style.display = 'none';
  progressContainer.style.display = 'block';
  
  // Simulate progress for UI (real progress is hard to track from silent MSI)
  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 5;
    if (progress > 95) progress = 95; // Wait for real completion
    progressFill.style.width = `${progress}%`;
  }, 500);

    try {
    statusText.innerText = "Installing Gamo Browser...";
    await invoke("install_gamo");
    
    clearInterval(interval);
    progressFill.style.width = '100%';
    statusText.innerText = "Installation Complete!";
    
    setTimeout(() => {
        // Close installer or show 'Launch' button
        statusText.innerText = "Launching...";
        // Close after 2 seconds
        setTimeout(() => invoke("close_app"), 2000);
    }, 1000);
    
  } catch (error) {
    clearInterval(interval);
    progressFill.style.background = '#ff4444';
    statusText.innerText = "Error: " + error;
    statusText.style.color = '#ff4444';
    installBtn.style.display = 'block';
    installBtn.innerText = "Retry";
  }
});
