import React, { useEffect, useRef } from 'react';

interface AtmosphericBackgroundProps {
  theme: 'dark' | 'light';
}

interface RainDrop {
  x: number;
  y: number;
  length: number;
  speed: number;
  opacity: number;
  width: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
}

interface SmokeWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  opacity: number;
  age: number;
  maxAge: number;
  phase: number;
}

interface SlowMoSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  isCrimson: boolean;
  life: number;
  maxLife: number;
}

export const AtmosphericBackground: React.FC<AtmosphericBackgroundProps> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Dark Mode Particles: Rain, Puddle Ripples, Cigar Smoke
    const rainDrops: RainDrop[] = Array.from({ length: 145 }, () => ({
      x: Math.random() * (width + 200),
      y: Math.random() * height,
      length: 14 + Math.random() * 24,
      speed: 10 + Math.random() * 11,
      opacity: 0.14 + Math.random() * 0.28,
      width: 0.8 + Math.random() * 0.9,
    }));

    const ripples: Ripple[] = [];
    const smokeWisps: SmokeWisp[] = [];
    let lightningAlpha = 0;
    let nextLightningTick = 320;

    // Light Mode Particles: Slow-Motion Sparks, Bullet Tracers, Gunsmoke, Dust Motes
    const slowSparks: SlowMoSpark[] = Array.from({ length: 42 }, () => ({
      x: width * (0.35 + Math.random() * 0.42),
      y: height * (0.38 + Math.random() * 0.18),
      vx: (Math.random() > 0.5 ? 1 : -1) * (0.12 + Math.random() * 0.28),
      vy: (Math.random() - 0.5) * 0.14,
      size: 1.2 + Math.random() * 2.4,
      opacity: 0.35 + Math.random() * 0.5,
      isCrimson: Math.random() < 0.28,
      life: Math.random() * 200,
      maxLife: 180 + Math.random() * 180,
    }));

    const dustMotes = Array.from({ length: 36 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0.06 + Math.random() * 0.1,
      vy: -0.04 + Math.random() * 0.08,
      r: 1 + Math.random() * 2.2,
      opacity: 0.18 + Math.random() * 0.3,
    }));

    let frameCount = 0;
    let rafId = 0;

    const render = () => {
      frameCount++;
      ctx.clearRect(0, 0, width, height);

      if (theme === 'dark') {
        // Subtle occasional distant lightning glow
        if (!prefersReducedMotion) {
          if (frameCount >= nextLightningTick) {
            lightningAlpha = 0.14;
            nextLightningTick = frameCount + 420 + Math.floor(Math.random() * 480);
          }
          if (lightningAlpha > 0.002) {
            ctx.fillStyle = `rgba(210, 225, 255, ${lightningAlpha})`;
            ctx.fillRect(0, 0, width, height);
            lightningAlpha *= 0.88;
          }
        }

        // Continuous Cigar Smoke rising gently from the mafioso's cigar region
        if (!prefersReducedMotion && frameCount % 6 === 0 && smokeWisps.length < 48) {
          smokeWisps.push({
            x: width * 0.565 + (Math.random() - 0.5) * 14,
            y: height * 0.44 + (Math.random() - 0.5) * 8,
            vx: 0.25 + Math.random() * 0.35,
            vy: -(0.55 + Math.random() * 0.5),
            radius: 7 + Math.random() * 6,
            maxRadius: 36 + Math.random() * 28,
            opacity: 0.16 + Math.random() * 0.1,
            age: 0,
            maxAge: 130 + Math.random() * 70,
            phase: Math.random() * Math.PI * 2,
          });
        }

        for (let i = smokeWisps.length - 1; i >= 0; i--) {
          const s = smokeWisps[i];
          s.age++;
          if (s.age >= s.maxAge) {
            smokeWisps.splice(i, 1);
            continue;
          }
          const progress = s.age / s.maxAge;
          s.x += s.vx + Math.sin(frameCount * 0.03 + s.phase) * 0.35;
          s.y += s.vy;
          s.radius = s.radius + (s.maxRadius - s.radius) * 0.025;
          const alpha = s.opacity * (1 - progress) * Math.min(1, progress * 4);

          const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.radius);
          grad.addColorStop(0, `rgba(225, 225, 232, ${alpha})`);
          grad.addColorStop(0.55, `rgba(180, 185, 198, ${alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(180, 185, 198, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Continuous Falling Rain Streaks
        ctx.lineCap = 'round';
        for (const drop of rainDrops) {
          ctx.strokeStyle = `rgba(203, 213, 225, ${drop.opacity})`;
          ctx.lineWidth = drop.width;
          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x - drop.length * 0.24, drop.y + drop.length);
          ctx.stroke();

          if (!prefersReducedMotion) {
            drop.x -= drop.speed * 0.24;
            drop.y += drop.speed;

            if (drop.y > height) {
              // Spawn occasional puddle ripple near bottom
              if (Math.random() < 0.18 && ripples.length < 24) {
                ripples.push({
                  x: drop.x,
                  y: height * (0.8 + Math.random() * 0.18),
                  radius: 1.5,
                  maxRadius: 10 + Math.random() * 14,
                  opacity: 0.26,
                });
              }
              drop.y = -drop.length - Math.random() * 80;
              drop.x = Math.random() * (width + 260);
            }
            if (drop.x < -60) {
              drop.x = width + Math.random() * 120;
            }
          }
        }

        // Ground Rain Ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i];
          r.radius += 0.45;
          r.opacity *= 0.94;
          if (r.radius >= r.maxRadius || r.opacity < 0.015) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.strokeStyle = `rgba(251, 191, 36, ${r.opacity * 0.7})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // LIGHT MODE: Slow-Motion Standoff Gunsmoke, Bullet Sparks & Sun Dust Motes
        if (!prefersReducedMotion && frameCount % 14 === 0 && smokeWisps.length < 36) {
          const fromLeft = Math.random() > 0.45;
          smokeWisps.push({
            x: width * (fromLeft ? 0.51 : 0.71) + (Math.random() - 0.5) * 18,
            y: height * 0.45 + (Math.random() - 0.5) * 14,
            vx: fromLeft ? 0.12 : -0.12,
            vy: -(0.1 + Math.random() * 0.15),
            radius: 10 + Math.random() * 8,
            maxRadius: 48 + Math.random() * 34,
            opacity: 0.14 + Math.random() * 0.08,
            age: 0,
            maxAge: 220 + Math.random() * 100,
            phase: Math.random() * Math.PI * 2,
          });
        }

        for (let i = smokeWisps.length - 1; i >= 0; i--) {
          const s = smokeWisps[i];
          s.age++;
          if (s.age >= s.maxAge) {
            smokeWisps.splice(i, 1);
            continue;
          }
          const progress = s.age / s.maxAge;
          s.x += s.vx + Math.sin(frameCount * 0.015 + s.phase) * 0.12;
          s.y += s.vy;
          s.radius = s.radius + (s.maxRadius - s.radius) * 0.014;
          const alpha = s.opacity * (1 - progress) * Math.min(1, progress * 3);

          const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.radius);
          grad.addColorStop(0, `rgba(255, 248, 235, ${alpha})`);
          grad.addColorStop(0.5, `rgba(214, 198, 175, ${alpha * 0.55})`);
          grad.addColorStop(1, 'rgba(214, 198, 175, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Slow-motion bullet sparks & glowing tracers
        for (const sp of slowSparks) {
          if (!prefersReducedMotion) {
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.life++;
            if (sp.life >= sp.maxLife) {
              sp.life = 0;
              sp.x = width * (0.47 + Math.random() * 0.25);
              sp.y = height * (0.41 + Math.random() * 0.1);
            }
          }
          const fade = Math.sin((sp.life / sp.maxLife) * Math.PI);
          const alpha = sp.opacity * fade;
          ctx.fillStyle = sp.isCrimson
            ? `rgba(220, 38, 38, ${alpha})`
            : `rgba(245, 158, 11, ${alpha})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
          ctx.fill();

          // Subtle slow-motion tracer tail
          ctx.strokeStyle = sp.isCrimson
            ? `rgba(220, 38, 38, ${alpha * 0.45})`
            : `rgba(251, 191, 36, ${alpha * 0.5})`;
          ctx.lineWidth = sp.size * 0.7;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(sp.x - sp.vx * 18, sp.y - sp.vy * 18);
          ctx.stroke();
        }

        // Warm golden sunlit dust motes
        for (const mote of dustMotes) {
          if (!prefersReducedMotion) {
            mote.x += mote.vx;
            mote.y += mote.vy;
            if (mote.x > width + 10) mote.x = -10;
            if (mote.y < -10) mote.y = height + 10;
            if (mote.y > height + 10) mote.y = -10;
          }
          ctx.fillStyle = `rgba(217, 169, 78, ${mote.opacity})`;
          ctx.beginPath();
          ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [theme]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* Dark Mode Scene: Rainy Street Cafe Mafioso with Cigar & Holstered Pistol */}
      <img
        src="/assets/images/mafia_dark_rain_bg.jpg"
        alt=""
        className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 animate-noir-drift ${
          theme === 'dark' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Light Mode Scene: Sunlit Vintage Street Slow-Motion Gunfight */}
      <img
        src="/assets/images/mafia_light_standoff_bg.jpg"
        alt=""
        className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 animate-slow-motion ${
          theme === 'light' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Continuous Particle Canvas (Rain + Smoke in Dark / Slow-Motion Sparks + Gunsmoke in Light) */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Measured Readability & Brand Scrim (Black-Red-Gold Dark / Warm Vintage Parchment Light) */}
      {theme === 'dark' ? (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 70% 25%, rgba(127, 29, 29, 0.24) 0%, rgba(9, 9, 11, 0.72) 55%, rgba(9, 9, 11, 0.88) 100%)',
          }}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(244, 239, 230, 0.78) 0%, rgba(236, 226, 209, 0.68) 48%, rgba(226, 213, 192, 0.84) 100%)',
          }}
        />
      )}
    </div>
  );
};
