/* ============================================
   ANTI-GRAVITY MOTIVATION - PHYSICS ENGINE
   High-Performance Animation System
   ============================================ */

// === CONFIGURATION ===
const CONFIG = {
    damping: 0.92,              // Inertia damping factor (0-1)
    mouseInfluence: 0.15,       // Mouse influence strength
    returnForce: 0.02,          // Force pulling elements back to origin
    maxVelocity: 5,             // Maximum velocity cap
    tiltStrength: 15,           // 3D tilt effect strength (degrees)
    particleCount: 80,          // Number of particles
    particleSpeed: 0.3,         // Particle movement speed
};

// === PHYSICS ELEMENT CLASS ===
class PhysicsElement {
    constructor(element, speed = 1) {
        this.element = element;
        this.speed = speed;
        this.x = 0;
        this.y = 0;
        this.vx = 0;  // Velocity X
        this.vy = 0;  // Velocity Y
        this.originX = 0;
        this.originY = 0;
        this.rotateX = 0;
        this.rotateY = 0;
    }

    update(mouseX, mouseY, deltaTime) {
        // Calculate distance from mouse
        const rect = this.element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const dx = mouseX - centerX;
        const dy = mouseY - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Apply force based on mouse proximity
        const force = Math.max(0, 1 - distance / 500);
        const forceX = (dx / distance) * force * CONFIG.mouseInfluence * this.speed;
        const forceY = (dy / distance) * force * CONFIG.mouseInfluence * this.speed;
        
        // Apply return force to origin
        const returnX = -this.x * CONFIG.returnForce;
        const returnY = -this.y * CONFIG.returnForce;
        
        // Update velocity with damping
        this.vx = (this.vx + forceX + returnX) * CONFIG.damping;
        this.vy = (this.vy + forceY + returnY) * CONFIG.damping;
        
        // Cap velocity
        const velocity = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (velocity > CONFIG.maxVelocity) {
            this.vx = (this.vx / velocity) * CONFIG.maxVelocity;
            this.vy = (this.vy / velocity) * CONFIG.maxVelocity;
        }
        
        // Update position
        this.x += this.vx;
        this.y += this.vy;
        
        // Apply transform
        this.element.style.transform = `translate(${this.x}px, ${this.y}px)`;
    }

    updateTilt(mouseX, mouseY) {
        const rect = this.element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        // Calculate relative position (-1 to 1)
        const relX = (mouseX - centerX) / (rect.width / 2);
        const relY = (mouseY - centerY) / (rect.height / 2);
        
        // Smooth tilt transition
        this.rotateY += (relX * CONFIG.tiltStrength - this.rotateY) * 0.1;
        this.rotateX += (-relY * CONFIG.tiltStrength - this.rotateX) * 0.1;
        
        this.element.querySelector('.card-inner').style.transform = 
            `perspective(1000px) rotateX(${this.rotateX}deg) rotateY(${this.rotateY}deg)`;
    }

    resetTilt() {
        this.rotateX += (0 - this.rotateX) * 0.1;
        this.rotateY += (0 - this.rotateY) * 0.1;
        
        this.element.querySelector('.card-inner').style.transform = 
            `perspective(1000px) rotateX(${this.rotateX}deg) rotateY(${this.rotateY}deg)`;
    }
}

// === PARTICLE SYSTEM ===
class Particle {
    constructor(canvas) {
        this.canvas = canvas;
        this.reset();
    }

    reset() {
        this.x = Math.random() * this.canvas.width;
        this.y = Math.random() * this.canvas.height;
        this.vx = (Math.random() - 0.5) * CONFIG.particleSpeed;
        this.vy = (Math.random() - 0.5) * CONFIG.particleSpeed;
        this.size = Math.random() * 2 + 1;
        this.opacity = Math.random() * 0.5 + 0.2;
        this.life = 1;
    }

    update(mouseX, mouseY) {
        // Mouse influence
        const dx = mouseX - this.x;
        const dy = mouseY - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 150) {
            const force = (150 - distance) / 150;
            this.vx += (dx / distance) * force * 0.05;
            this.vy += (dy / distance) * force * 0.05;
        }
        
        // Apply damping
        this.vx *= 0.99;
        this.vy *= 0.99;
        
        // Update position
        this.x += this.vx;
        this.y += this.vy;
        
        // Wrap around screen
        if (this.x < 0) this.x = this.canvas.width;
        if (this.x > this.canvas.width) this.x = 0;
        if (this.y < 0) this.y = this.canvas.height;
        if (this.y > this.canvas.height) this.y = 0;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(102, 126, 234, ${this.opacity})`;
        ctx.fill();
    }
}

// === MAIN APPLICATION ===
class AntiGravityApp {
    constructor() {
        this.mouseX = window.innerWidth / 2;
        this.mouseY = window.innerHeight / 2;
        this.targetMouseX = this.mouseX;
        this.targetMouseY = this.mouseY;
        this.lastTime = performance.now();
        this.fps = 60;
        this.frameCount = 0;
        this.lastFpsUpdate = performance.now();
        
        this.physicsElements = [];
        this.particles = [];
        this.hoveredCard = null;
        
        this.init();
    }

    init() {
        this.setupCanvas();
        this.setupPhysicsElements();
        this.setupParticles();
        this.setupEventListeners();
        this.animate();
    }

    setupCanvas() {
        this.canvas = document.getElementById('particleCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    setupPhysicsElements() {
        // Setup motivation cards
        const cards = document.querySelectorAll('.motivation-card');
        cards.forEach(card => {
            const speed = parseFloat(card.dataset.floatSpeed) || 1;
            this.physicsElements.push(new PhysicsElement(card, speed));
        });

        // Setup crystal orbs
        const orbs = document.querySelectorAll('.crystal-orb');
        orbs.forEach(orb => {
            const speed = parseFloat(orb.dataset.orbSpeed) || 1;
            this.physicsElements.push(new PhysicsElement(orb, speed));
        });
    }

    setupParticles() {
        for (let i = 0; i < CONFIG.particleCount; i++) {
            this.particles.push(new Particle(this.canvas));
        }
    }

    setupEventListeners() {
        // Mouse move with smooth interpolation
        window.addEventListener('mousemove', (e) => {
            this.targetMouseX = e.clientX;
            this.targetMouseY = e.clientY;
            
            // Update custom cursor
            this.updateCursor(e.clientX, e.clientY);
            
            // Update glow follow
            this.updateGlowFollow(e.clientX, e.clientY);
        });

        // Card hover for tilt effect
        const cards = document.querySelectorAll('.motivation-card');
        cards.forEach(card => {
            card.addEventListener('mouseenter', () => {
                this.hoveredCard = card;
                document.querySelector('.cursor').style.transform = 'scale(2)';
                document.querySelector('.cursor-follower').style.transform = 'scale(1.5)';
            });

            card.addEventListener('mouseleave', () => {
                this.hoveredCard = null;
                document.querySelector('.cursor').style.transform = 'scale(1)';
                document.querySelector('.cursor-follower').style.transform = 'scale(1)';
            });

            card.addEventListener('mousemove', (e) => {
                if (this.hoveredCard === card) {
                    const physicsEl = this.physicsElements.find(el => el.element === card);
                    if (physicsEl) {
                        physicsEl.updateTilt(e.clientX, e.clientY);
                    }
                }
            });
        });

        // Window resize
        window.addEventListener('resize', () => {
            this.resizeCanvas();
        });
    }

    updateCursor(x, y) {
        const cursor = document.querySelector('.cursor');
        const follower = document.querySelector('.cursor-follower');
        
        cursor.style.left = x - 5 + 'px';
        cursor.style.top = y - 5 + 'px';
        
        // Delayed follower
        setTimeout(() => {
            follower.style.left = x - 20 + 'px';
            follower.style.top = y - 20 + 'px';
        }, 100);
    }

    updateGlowFollow(x, y) {
        const glow = document.querySelector('.glow-follow');
        glow.style.left = x - 150 + 'px';
        glow.style.top = y - 150 + 'px';
    }

    animate() {
        const currentTime = performance.now();
        const deltaTime = (currentTime - this.lastTime) / 16.67; // Normalize to 60fps
        this.lastTime = currentTime;

        // Smooth mouse interpolation
        this.mouseX += (this.targetMouseX - this.mouseX) * 0.1;
        this.mouseY += (this.targetMouseY - this.mouseY) * 0.1;

        // Update physics elements
        this.physicsElements.forEach(el => {
            el.update(this.mouseX, this.mouseY, deltaTime);
            
            // Reset tilt if not hovered
            if (el.element.classList.contains('motivation-card') && el.element !== this.hoveredCard) {
                el.resetTilt();
            }
        });

        // Update and draw particles
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.particles.forEach(particle => {
            particle.update(this.mouseX, this.mouseY);
            particle.draw(this.ctx);
        });

        // Calculate FPS
        this.frameCount++;
        if (currentTime - this.lastFpsUpdate >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastFpsUpdate = currentTime;
            document.getElementById('fps').textContent = this.fps;
        }

        requestAnimationFrame(() => this.animate());
    }
}

// === INITIALIZE APP ===
window.addEventListener('DOMContentLoaded', () => {
    new AntiGravityApp();
});
