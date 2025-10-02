// Ruleta
const ruletaCanvas = document.getElementById('ruleta');
const ctx = ruletaCanvas.getContext('2d');
const partes = 16;
const angulo = 2 * Math.PI / partes;
const colores = ['#f6ae01', '#fff', '#f6ae01', '#fff'];
let ruletaGirando = false;
let anguloActual = 0;

// Audio para la ruleta - generado con Web Audio API
let audioContext;
let ruletaSpinSound;
let ruletaStopSound;

// Función para crear sonidos sintéticos con volumen variable
function createBeepSound(frequency, duration, volume = 0.1, type = 'sine') {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    return {
        play: function() {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = frequency;
            oscillator.type = type;
            
            gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration);
        }
    };
}

// Crear sonidos con fade in/out
ruletaSpinSound = {
    volume: 0,
    maxVolume: 0.15,
    fadeInDuration: 500, // 0.5 segundos
    fadeOutDuration: 500, // 0.5 segundos
    
    play: function() {
        this.volume = 0;
        this.startTime = Date.now();
        this.fadingOut = false;
        
        // Fade in gradual
        this.fadeInInterval = setInterval(() => {
            const elapsed = Date.now() - this.startTime;
            if (elapsed < this.fadeInDuration) {
                this.volume = (elapsed / this.fadeInDuration) * this.maxVolume;
            } else {
                this.volume = this.maxVolume;
                clearInterval(this.fadeInInterval);
            }
        }, 50);
        
        // Sonido principal
        this.interval = setInterval(() => {
            if (!this.fadingOut) {
                createBeepSound(400, 0.1, this.volume, 'square').play();
            }
        }, 100);
    },
    
    startFadeOut: function() {
        if (this.fadingOut) return;
        this.fadingOut = true;
        this.fadeStartTime = Date.now();
        const initialVolume = this.volume;
        
        this.fadeOutInterval = setInterval(() => {
            const elapsed = Date.now() - this.fadeStartTime;
            if (elapsed < this.fadeOutDuration) {
                this.volume = initialVolume * (1 - elapsed / this.fadeOutDuration);
            } else {
                this.volume = 0;
                clearInterval(this.fadeOutInterval);
            }
        }, 50);
    },
    
    pause: function() {
        if (this.interval) {
            clearInterval(this.interval);
        }
        if (this.fadeInInterval) {
            clearInterval(this.fadeInInterval);
        }
        if (this.fadeOutInterval) {
            clearInterval(this.fadeOutInterval);
        }
        this.volume = 0;
        this.fadingOut = false;
    }
};

ruletaStopSound = {
    play: function() {
        createBeepSound(800, 0.5, 0.12, 'sine').play();
        setTimeout(() => createBeepSound(600, 0.3, 0.10, 'sine').play(), 200);
    }
};

function dibujarRuleta() {
    ctx.clearRect(0, 0, ruletaCanvas.width, ruletaCanvas.height);
    for (let i = 0; i < partes; i++) {
        ctx.beginPath();
        ctx.moveTo(200, 200);
        ctx.arc(200, 200, 190, angulo * i + anguloActual, angulo * (i + 1) + anguloActual);
        ctx.closePath();
        ctx.fillStyle = colores[i % colores.length];
        ctx.fill();
        // Número
        ctx.save();
        ctx.translate(200, 200);
        ctx.rotate(angulo * (i + 0.5) + anguloActual);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 22px Segoe UI';
        ctx.fillStyle = '#280e00';
        ctx.fillText(`#${i + 1}`, 120, 0);
        ctx.restore();
    }
}
dibujarRuleta();

const girarBtn = document.getElementById('girar-btn');
const modalRuleta = document.getElementById('modal-ruleta');
const resultadoRuleta = document.getElementById('resultado-ruleta');
const cerrarModalRuleta = document.getElementById('cerrar-modal-ruleta');
const ruletaIndicador = document.querySelector('.ruleta-indicador');

girarBtn.addEventListener('click', () => {
    if (ruletaGirando) return;
    ruletaGirando = true;
    
    // Iniciar animación del indicador
    ruletaIndicador.classList.add('girando');
    
    // Reproducir sonido de girar
    try {
        ruletaSpinSound.play();
    } catch(e) {
        console.log('Error reproduciendo sonido de girar:', e);
    }
    
    let vueltas = Math.floor(Math.random() * 4) + 6; // Entre 6-9 vueltas (más vueltas)
    let destino = Math.floor(Math.random() * partes);
    let anguloFinal = 2 * Math.PI * vueltas + (2 * Math.PI * destino / partes) + (angulo / 2) - Math.PI / 2;
    let inicio = anguloActual;
    
    // Duración random: mínimo 3 segundos, máximo 6 segundos
    let duracion = Math.floor(Math.random() * 3000) + 3000; // 3000-6000ms
    let fadeOutStart = (duracion - 500) / duracion; // Calcular cuándo empezar fade-out
    
    let start = null;
    function animarRuleta(ts) {
        if (!start) start = ts;
        let progreso = (ts - start) / duracion;
        if (progreso > 1) progreso = 1;
        
        // Iniciar fade-out 0.5 segundos antes del final (dinámico)
        if (progreso > fadeOutStart && !ruletaSpinSound.fadingOut) {
            ruletaSpinSound.startFadeOut();
        }
        
        anguloActual = inicio + (anguloFinal - inicio) * easeOutCubic(progreso);
        dibujarRuleta();
        if (progreso < 1) {
            requestAnimationFrame(animarRuleta);
        } else {
            ruletaGirando = false;
            
            // Detener animación del indicador
            ruletaIndicador.classList.remove('girando');
            
            // Parar sonido de girar y reproducir sonido de parada
            try {
                ruletaSpinSound.pause();
                ruletaStopSound.play();
            } catch(e) {
                console.log('Error reproduciendo sonido de parada:', e);
            }
            
            let anguloAjustado = (anguloActual + Math.PI / 2 - (angulo / 2)) % (2 * Math.PI);
            if (anguloAjustado < 0) anguloAjustado += 2 * Math.PI;
            let idx = Math.round(partes - (anguloAjustado / angulo)) % partes;
            if (idx === 0) idx = partes;
            resultadoRuleta.textContent = `¡Te tocó el número #${idx}!`;
            modalRuleta.classList.remove('hidden');
        }
    }
    requestAnimationFrame(animarRuleta);
});

cerrarModalRuleta.addEventListener('click', () => {
    modalRuleta.classList.add('hidden');
});

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}
