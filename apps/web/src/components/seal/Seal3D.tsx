import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Seal3DProps {
  /** Normalized scroll progress 0..1 driving the physical impression strike */
  scrollProgress: number;
  className?: string;
}

/**
 * Lazy-loaded Three.js brushed-brass & matte-stone verification medallion.
 * Strictly obeys DESIGN_SYSTEM.md §20-§22:
 * - Single asset family (the verification seal)
 * - Brushed brass/copper metal + matte stone only
 * - Soft warm museum key + fill light
 * - Low triangle count (<6k triangles)
 * - Scrubbed to scroll progress (never time-based autoplay)
 */
export default function Seal3D({ scrollProgress, className = '' }: Seal3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(scrollProgress);

  useEffect(() => {
    progressRef.current = Math.max(0, Math.min(1, scrollProgress));
  }, [scrollProgress]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    camera.position.set(0, 0.25, 5.4);

    // Soft museum key + warm fill lighting (no colored rim lights, no glow)
    const ambient = new THREE.AmbientLight(0xede7dc, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfaf0dc, 2.2);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc9b48a, 0.85);
    fillLight.position.set(-4, -1.5, 3);
    scene.add(fillLight);

    // Procedural brushed-metal texture canvas
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256;
    bumpCanvas.height = 256;
    const bctx = bumpCanvas.getContext('2d');
    if (bctx) {
      bctx.fillStyle = '#808080';
      bctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 600; i++) {
        const y = Math.random() * 256;
        const alpha = 0.04 + Math.random() * 0.08;
        bctx.strokeStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
        bctx.beginPath();
        bctx.moveTo(0, y);
        bctx.lineTo(256, y);
        bctx.stroke();
      }
    }
    const brushedBump = new THREE.CanvasTexture(bumpCanvas);
    brushedBump.wrapS = THREE.RepeatWrapping;
    brushedBump.wrapT = THREE.RepeatWrapping;

    // Materials: matte stone + brushed brass/copper only
    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x2c2925,
      roughness: 0.86,
      metalness: 0.08,
      bumpMap: brushedBump,
      bumpScale: 0.015,
    });

    const brassMaterial = new THREE.MeshStandardMaterial({
      color: 0xb5651d,
      roughness: 0.34,
      metalness: 0.82,
      bumpMap: brushedBump,
      bumpScale: 0.02,
    });

    const antiqueBrassMaterial = new THREE.MeshStandardMaterial({
      color: 0x9c7a44,
      roughness: 0.42,
      metalness: 0.78,
      bumpMap: brushedBump,
      bumpScale: 0.015,
    });

    const sealGroup = new THREE.Group();
    scene.add(sealGroup);

    // Base stone tablet disc
    const baseGeo = new THREE.CylinderGeometry(1.65, 1.72, 0.24, 64);
    const baseMesh = new THREE.Mesh(baseGeo, stoneMaterial);
    baseMesh.rotation.x = Math.PI / 2;
    sealGroup.add(baseMesh);

    // Outer struck brass rim
    const outerRimGeo = new THREE.TorusGeometry(1.52, 0.085, 20, 72);
    const outerRim = new THREE.Mesh(outerRimGeo, antiqueBrassMaterial);
    outerRim.position.z = 0.13;
    sealGroup.add(outerRim);

    // Inner calibration ring
    const innerRingGeo = new THREE.TorusGeometry(1.08, 0.035, 16, 64);
    const innerRing = new THREE.Mesh(innerRingGeo, brassMaterial);
    innerRing.position.z = 0.14;
    sealGroup.add(innerRing);

    // Four cardinal assay ticks
    const tickGeo = new THREE.BoxGeometry(0.06, 0.22, 0.05);
    for (let i = 0; i < 4; i++) {
      const tick = new THREE.Mesh(tickGeo, antiqueBrassMaterial);
      const angle = (i * Math.PI) / 2;
      tick.position.set(Math.cos(angle) * 1.3, Math.sin(angle) * 1.3, 0.14);
      tick.rotation.z = angle + Math.PI / 2;
      sealGroup.add(tick);
    }

    // Center diamond die (moves slightly inward as scroll strikes the seal)
    const dieGroup = new THREE.Group();
    const diamondGeo = new THREE.OctahedronGeometry(0.62, 0);
    diamondGeo.scale(0.86, 1.05, 0.26);
    const diamond = new THREE.Mesh(diamondGeo, brassMaterial);
    dieGroup.add(diamond);

    const frameGeo = new THREE.TorusGeometry(0.66, 0.04, 12, 4);
    const frame = new THREE.Mesh(frameGeo, antiqueBrassMaterial);
    frame.rotation.z = Math.PI / 4;
    frame.position.z = 0.02;
    dieGroup.add(frame);

    dieGroup.position.z = 0.28;
    sealGroup.add(dieGroup);

    const renderFrame = () => {
      const p = progressRef.current;
      // Scroll-scrubbed gentle rotation & physical press strike
      sealGroup.rotation.y = -0.32 + p * 0.52;
      sealGroup.rotation.x = 0.14 - p * 0.18;
      dieGroup.position.z = 0.34 - p * 0.2;
      renderer.render(scene, camera);
    };

    let rafId = 0;
    const animate = () => {
      renderFrame();
      rafId = window.requestAnimationFrame(animate);
    };
    rafId = window.requestAnimationFrame(animate);

    const handleResize = () => {
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      baseGeo.dispose();
      outerRimGeo.dispose();
      innerRingGeo.dispose();
      tickGeo.dispose();
      diamondGeo.dispose();
      frameGeo.dispose();
      stoneMaterial.dispose();
      brassMaterial.dispose();
      antiqueBrassMaterial.dispose();
      brushedBump.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`h-[340px] w-[340px] sm:h-[420px] sm:w-[420px] ${className}`}
      aria-hidden="true"
    />
  );
}
