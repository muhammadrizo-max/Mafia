import React, { useEffect, useRef } from 'react';

interface GameSkyBackgroundProps {
  phase: 'lobby' | 'day' | 'night';
  mafiaAdvantage: number; // -1 (Citizens winning) to +1 (Mafia winning)
}

interface Star {
  x: number;
  y: number;
  r: number;
  twinkleSpeed: number;
  phase: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
  active: boolean;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  isStorm: boolean;
  opacity: number;
}

export const GameSkyBackground: React.FC<GameSkyBackgroundProps> = ({
  phase,
  mafiaAdvantage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(phase);
  const advantageRef = useRef(mafiaAdvantage);

  phaseRef.current = phase;
  advantageRef.current = mafiaAdvantage;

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

    // Stars & Shooting Stars (Night)
    const stars: Star[] = Array.from({ length: 130 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.72,
      r: 0.7 + Math.random() * 1.8,
      twinkleSpeed: 0.02 + Math.random() * 0.04,
      phase: Math.random() * Math.PI * 2,
    }));

    const shootingStars: ShootingStar[] = [];
    let nextMeteorTick = 90;

    // Fluffy Day Clouds + Dark Storm Clouds (driven by Mafia advantage)
    const clouds: Cloud[] = Array.from({ length: 12 }, (_, idx) => ({
      x: (idx / 12) * (width + 400) - 200,
      y: height * (0.08 + (idx % 5) * 0.09),
      scale: 0.7 + Math.random() * 0.9,
      speed: 0.18 + Math.random() * 0.25,
      isStorm: idx % 2 === 0,
      opacity: 0.55 + Math.random() * 0.3,
    }));

    // Smoothly interpolated visual state (0 = day, 1 = night, storm 0..1)
    let nightBlend = phaseRef.current === 'night' ? 1 : phaseRef.current === 'lobby' ? 0.65 : 0;
    let stormBlend = Math.max(0, advantageRef.current);
    let tick = 0;
    let rafId = 0;
    let stormFlash = 0;

    const drawCloud = (c: Cloud, darkFactor: number, isNight: number) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);

      // Base color: bright warm ivory in peaceful day -> deep charcoal/crimson-slate as Mafia dominates or night falls
      const r = Math.round(255 - darkFactor * 205 - isNight * 185);
      const g = Math.round(248 - darkFactor * 215 - isNight * 185);
      const b = Math.round(238 - darkFactor * 200 - isNight * 165);
      const alpha = Math.min(0.92, c.opacity * (0.5 + darkFactor * 0.5));

      ctx.fillStyle = `rgba(${Math.max(18, r)}, ${Math.max(16, g)}, ${Math.max(24, b)}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.arc(42, -10, 52, 0, Math.PI * 2);
      ctx.arc(92, 0, 40, 0, Math.PI * 2);
      ctx.arc(46, 18, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      tick++;
      const targetNight =
        phaseRef.current === 'night' ? 1 : phaseRef.current === 'lobby' ? 0.55 : 0;
      const targetStorm = Math.max(0, Math.min(1, advantageRef.current));

      nightBlend += (targetNight - nightBlend) * 0.03;
      stormBlend += (targetStorm - stormBlend) * 0.025;

      // 1. Dynamic Sky Gradient (Day -> Dusk -> Night, darkened by Mafia storm)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      const dayTop = [56, 128, 196];
      const nightTop = [9, 11, 28];
      const stormTop = [22, 16, 24];

      const mix = (a: number, b: number, t: number) => a + (b - a) * t;

      const topR = Math.round(mix(mix(dayTop[0], nightTop[0], nightBlend), stormTop[0], stormBlend * 0.85));
      const topG = Math.round(mix(mix(dayTop[1], nightTop[1], nightBlend), stormTop[1], stormBlend * 0.85));
      const topB = Math.round(mix(mix(dayTop[2], nightTop[2], nightBlend), stormTop[2], stormBlend * 0.85));

      const botR = Math.round(mix(mix(242, 22, nightBlend), 45, stormBlend * 0.75));
      const botG = Math.round(mix(mix(204, 18, nightBlend), 18, stormBlend * 0.75));
      const botB = Math.round(mix(mix(152, 42, nightBlend), 24, stormBlend * 0.75));

      skyGrad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
      skyGrad.addColorStop(1, `rgb(${botR}, ${botG}, ${botB})`);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Twinkling Stars & Shooting Stars (Night / Dusk, dimmed if dark storm clouds cover sky)
      const starVisibility = Math.max(0, (nightBlend - 0.25) / 0.75) * (1 - stormBlend * 0.78);
      if (starVisibility > 0.02) {
        for (const s of stars) {
          const twinkle = 0.45 + 0.55 * Math.sin(tick * s.twinkleSpeed + s.phase);
          ctx.fillStyle = `rgba(255, 250, 230, ${starVisibility * twinkle})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Periodic Shooting Stars (Uchuvchi yulduzlar)
        if (!prefersReducedMotion && tick >= nextMeteorTick) {
          nextMeteorTick = tick + 150 + Math.floor(Math.random() * 180);
          shootingStars.push({
            x: width * (0.2 + Math.random() * 0.65),
            y: height * (0.04 + Math.random() * 0.22),
            vx: 8 + Math.random() * 5,
            vy: 3.5 + Math.random() * 2.5,
            length: 75 + Math.random() * 55,
            alpha: 1,
            active: true,
          });
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const ms = shootingStars[i];
          if (!prefersReducedMotion) {
            ms.x += ms.vx;
            ms.y += ms.vy;
            ms.alpha -= 0.022;
          }
          if (ms.alpha <= 0) {
            shootingStars.splice(i, 1);
            continue;
          }
          const grad = ctx.createLinearGradient(
            ms.x,
            ms.y,
            ms.x - ms.vx * 6,
            ms.y - ms.vy * 6
          );
          grad.addColorStop(0, `rgba(255, 245, 200, ${ms.alpha * starVisibility})`);
          grad.addColorStop(1, 'rgba(255, 245, 200, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ms.x, ms.y);
          ctx.lineTo(ms.x - ms.vx * 6, ms.y - ms.vy * 6);
          ctx.stroke();
        }
      }

      // 3. Animated Sun (Day) & Moon (Night) Celestial Arc
      const sunVisibility = Math.max(0, 1 - nightBlend * 1.4);
      if (sunVisibility > 0.01) {
        const sunX = width * 0.8 + Math.sin(tick * 0.002) * 30;
        const sunY = height * (0.16 + nightBlend * 0.55);
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 140);
        sunGlow.addColorStop(0, `rgba(255, 240, 160, ${0.95 * sunVisibility * (1 - stormBlend * 0.5)})`);
        sunGlow.addColorStop(0.35, `rgba(251, 191, 36, ${0.42 * sunVisibility * (1 - stormBlend * 0.6)})`);
        sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 140, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(254, 243, 199, ${sunVisibility * (1 - stormBlend * 0.4)})`;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      const moonVisibility = Math.max(0, (nightBlend - 0.2) / 0.8);
      if (moonVisibility > 0.01) {
        const moonX = width * 0.82 - Math.sin(tick * 0.0018) * 24;
        const moonY = height * (0.17 + (1 - moonVisibility) * 0.45);
        const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 120);
        moonGlow.addColorStop(0, `rgba(241, 245, 249, ${0.45 * moonVisibility * (1 - stormBlend * 0.5)})`);
        moonGlow.addColorStop(1, 'rgba(148, 163, 184, 0)');
        ctx.fillStyle = moonGlow;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 120, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(248, 250, 252, ${0.92 * moonVisibility * (1 - stormBlend * 0.45)})`;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 30, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Drifting Clouds (Day clouds always visible; Storm dark clouds intensify when Mafia is winning!)
      for (const c of clouds) {
        if (!prefersReducedMotion) {
          c.x += c.speed * (1 + stormBlend * 0.9);
          if (c.x > width + 220) {
            c.x = -220;
            c.y = height * (0.06 + Math.random() * 0.36);
          }
        }
        // In peaceful Night, keep light clouds subtle; if Mafia winning (stormBlend > 0), dark clouds roll across BOTH day & night!
        const shouldShow = c.isStorm
          ? stormBlend > 0.15 || nightBlend < 0.7
          : nightBlend < 0.65 || stormBlend > 0.35;
        if (shouldShow) {
          const effectiveDark = c.isStorm ? Math.max(stormBlend, 0.1) : stormBlend * 0.85;
          const visibilityBoost = stormBlend > 0.2 ? 1 : Math.max(0.22, 1 - nightBlend * 0.7);
          drawCloud({ ...c, opacity: c.opacity * visibilityBoost }, effectiveDark, nightBlend);
        }
      }

      // Ominous Crimson/White Storm Lightning when Mafia dominates
      if (!prefersReducedMotion && stormBlend > 0.35) {
        if (Math.random() < 0.008 * stormBlend) {
          stormFlash = 0.22 * stormBlend;
        }
        if (stormFlash > 0.005) {
          ctx.fillStyle = `rgba(220, 60, 60, ${stormFlash})`;
          ctx.fillRect(0, 0, width, height);
          stormFlash *= 0.86;
        }
      }

      // 5. Distant City Skyline Silhouette at Horizon
      const horizonY = height;
      ctx.fillStyle = `rgba(12, 10, 14, ${0.45 + nightBlend * 0.4 + stormBlend * 0.15})`;
      const buildingWidths = [70, 50, 95, 65, 110, 55, 85, 75, 100, 60, 90, 80];
      const buildingHeights = [85, 130, 95, 160, 110, 145, 90, 175, 120, 100, 150, 105];
      let bx = 0;
      let idx = 0;
      while (bx < width) {
        const bw = buildingWidths[idx % buildingWidths.length];
        const bh = buildingHeights[idx % buildingHeights.length];
        ctx.fillRect(bx, horizonY - bh, bw - 3, bh);
        bx += bw;
        idx++;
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
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
