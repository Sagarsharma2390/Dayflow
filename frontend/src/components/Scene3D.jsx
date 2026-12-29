import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

// Smooth 60fps interactive 3D-depth particle mesh + floating translucent 3D orbs & cubes
// Adapts automatically between airy Light Mode and rich Dark Mode
const Scene3D = () => {
  const { isDark } = useTheme();
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const pointer = { x: width / 2, y: height / 2, tx: width / 2, ty: height / 2 };
    const count = window.innerWidth < 640 ? 28 : 58;

    const stars = Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * width * 1.4,
      y: (Math.random() - 0.5) * height * 1.4,
      z: Math.random() * 820 + 180,
      r: Math.random() * 2.3 + 1,
      speed: Math.random() * 0.34 + 0.12,
      hue: [212, 250, 192, 278][Math.floor(Math.random() * 4)],
    }));

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMove = (e) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMove);

    const render = () => {
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      const offsetX = (pointer.x - width / 2) * 0.08;
      const offsetY = (pointer.y - height / 2) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const fov = 500;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= s.speed;
        if (s.z < 120) {
          s.z = 1000;
          s.x = (Math.random() - 0.5) * width * 1.4;
          s.y = (Math.random() - 0.5) * height * 1.4;
        }

        const scale = fov / s.z;
        const px = width / 2 + (s.x - offsetX * 2) * scale;
        const py = height / 2 + (s.y - offsetY * 2) * scale;
        const radius = Math.max(0.7, s.r * scale);
        const alpha = Math.min(isDark ? 0.72 : 0.42, (1 - s.z / 1000) * (isDark ? 0.9 : 0.55));

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${s.hue}, 88%, ${isDark ? 70 : 54}%, ${alpha})`;
        ctx.fill();

        for (let j = i + 1; j < stars.length; j++) {
          const s2 = stars[j];
          const sc2 = fov / s2.z;
          const px2 = width / 2 + (s2.x - offsetX * 2) * sc2;
          const py2 = height / 2 + (s2.y - offsetY * 2) * sc2;
          const dist = Math.hypot(px - px2, py - py2);
          if (dist < 118) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px2, py2);
            ctx.strokeStyle = `hsla(225, 85%, ${isDark ? 72 : 58}%, ${(1 - dist / 118) * (isDark ? 0.2 : 0.11)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMove);
    };
  }, [isDark]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          isDark
            ? 'bg-[radial-gradient(ellipse_at_top_left,_#1e1b4b_0%,_#0f172a_48%,_#020617_100%)]'
            : 'bg-[radial-gradient(ellipse_at_top_left,_#dbeafe_0%,_#eef2ff_42%,_#f8fafc_100%)]'
        }`}
      />

      {/* Floating 3D Aurora Orbs */}
      <div
        className={`orb-float-slow absolute -top-24 -left-20 w-72 sm:w-[27rem] h-72 sm:h-[27rem] rounded-full blur-2xl transition-opacity duration-500 ${
          isDark
            ? 'bg-gradient-to-br from-cyan-500/28 via-blue-600/24 to-indigo-600/20'
            : 'bg-gradient-to-br from-cyan-300/45 via-blue-300/35 to-indigo-300/25'
        }`}
      />
      <div
        className={`orb-float-mid absolute top-1/3 -right-28 w-72 sm:w-[30rem] h-72 sm:h-[30rem] rounded-full blur-2xl transition-opacity duration-500 ${
          isDark
            ? 'bg-gradient-to-br from-violet-500/28 via-fuchsia-500/18 to-indigo-500/18'
            : 'bg-gradient-to-br from-violet-300/40 via-fuchsia-200/30 to-blue-200/25'
        }`}
      />
      <div
        className={`orb-float-fast absolute -bottom-24 left-1/4 w-64 sm:w-[24rem] h-64 sm:h-[24rem] rounded-full blur-2xl transition-opacity duration-500 ${
          isDark
            ? 'bg-gradient-to-br from-emerald-400/22 via-teal-500/18 to-cyan-500/18'
            : 'bg-gradient-to-br from-emerald-200/40 via-teal-200/30 to-cyan-200/25'
        }`}
      />

      {/* Floating 3D Glass Cubes */}
      <div className="hidden md:block cube-stage absolute top-28 right-[9%]">
        <div className={`cube-3d ${isDark ? 'opacity-45' : 'opacity-30'}`} />
      </div>
      <div className="hidden lg:block cube-stage absolute bottom-24 left-[12%]">
        <div className={`cube-3d cube-3d-sm ${isDark ? 'opacity-35' : 'opacity-25'}`} />
      </div>

      {/* 3D Depth Particle Mesh */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};

export default Scene3D;
