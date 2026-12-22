import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ARRIVING_GLASS_X,
  CHAMELEON_LEFT_X,
  CHAMELEON_RIGHT_X,
  CLIP_FRAMES,
  CROP_HEIGHT,
  CROP_TOP,
  FIRST_FRAME_URL,
  HERO_TEAS,
  LEAVING_GLASS_X,
  REST_GLASS_X,
  WALK_CLIP_URL,
  mapArrivingGlassX,
} from '../data/heroData';
import { formatEGP } from '../data/products';
import {
  BaskerWebGLRenderer,
  renderCardGlassCanvas,
  renderFallbackGlassCanvas,
} from '../lib/webglHero';
import { ArrowLeftIcon, BasketIcon } from './Icons';

interface ChameleonHeroProps {
  onAddHeroTea: (productId: string, sourceEl: HTMLElement | null, glassCanvas: HTMLCanvasElement | null) => void;
  reducedMotion: boolean;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function mixNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const SEGMENTS = HERO_TEAS.length - 1; // 3 scroll transitions linking 4 teas

export function ChameleonHero({ onAddHeroTea, reducedMotion }: ChameleonHeroProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<BaskerWebGLRenderer | null>(null);
  const stillImgRef = useRef<HTMLImageElement | null>(null);
  const cardCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([null, null, null, null]);
  const labelLeaveRef = useRef<HTMLDivElement>(null);
  const labelArriveRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const scrollBarRef = useRef<HTMLDivElement>(null);

  const [activeTeaIdx, setActiveTeaIdx] = useState(0);
  const [glassPair, setGlassPair] = useState<{ from: number; to: number }>({ from: 0, to: 1 });
  const [prevTeaIdx, setPrevTeaIdx] = useState<number | null>(null);
  const [cardBlend, setCardBlend] = useState<number>(1); // 1 = fully showing activeTeaIdx
  const [assetsReady, setAssetsReady] = useState(false);
  const [stillLoaded, setStillLoaded] = useState(false);
  const [dipKey, setDipKey] = useState(0);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 860,
  }));

  // Frame storage & decoding queue
  const jpegFramesRef = useRef<(Blob | null)[]>(new Array(CLIP_FRAMES.length).fill(null));
  const bitmapCacheRef = useRef<Map<number, ImageBitmap>>(new Map());
  const decodingSetRef = useRef<Set<number>>(new Set());
  const captureDoneRef = useRef(false);

  // Smooth scroll progress refs (target vs damped current)
  const scrollStateRef = useRef({
    targetProgress: 0, // 0..1 mapped from scroll position
    smoothProgress: 0, // lerped at 60fps for silk-smooth scrubbing
    renderedFrameIdx: -1,
    lastFromTea: 0,
    lastToTea: 1,
    lastCardTea: 0,
    lastSwapNorm: 1,
  });

  // Update viewport dimensions on resize
  useEffect(() => {
    const updateSize = () => {
      setViewport({
        w: heroRef.current?.clientWidth || window.innerWidth,
        h: heroRef.current?.clientHeight || window.innerHeight,
      });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Track page scroll position over the pinned hero track
  useEffect(() => {
    if (reducedMotion) return;

    const updateTargetFromScroll = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const totalScrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const raw = -rect.top / totalScrollable;
      scrollStateRef.current.targetProgress = Math.max(0, Math.min(1, raw));
    };

    updateTargetFromScroll();
    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', updateTargetFromScroll);
    return () => {
      window.removeEventListener('scroll', updateTargetFromScroll);
      window.removeEventListener('resize', updateTargetFromScroll);
    };
  }, [reducedMotion]);

  // Compute scene camera transform according to Section 6
  const computeSceneLayout = useCallback((w: number, h: number, frameIdx: number) => {
    const isLandscape = w >= h;
    if (isLandscape) {
      const u = Math.min(w / 1440, h / 860);
      const navH = Math.max(46, 70 * u);
      const navBottom = 20 * u + navH;
      const cardH = Math.max(118, 178 * u);
      const groundY = Math.min(h * 0.76, h - 34 * u - cardH);
      const scale = Math.min(w / 1735, Math.max(0.25, (groundY - navBottom - 14 * u) / 633));
      const viewW = w / scale;
      const viewLeft = 70 - (viewW - 1735) * 0.36;
      const viewTop = 836 - groundY / scale;
      return { isLandscape, u, scale, viewLeft, viewTop, groundY };
    } else {
      const u = Math.min(w / 390, h / 760);
      const groundY = h - 14 - 238 * u;
      const scale = Math.min(w / 1180, Math.max(0.22, (groundY - 196 * u) / 633));
      const viewW = w / scale;
      const inSmooth = smoothstep(2, 40, frameIdx);
      const outSmooth = 1 - smoothstep(88, 126, frameIdx);
      const panFactor = frameIdx > 40 ? outSmooth : inSmooth;
      const centerX = mixNum(760, 660, frameIdx > 0 ? panFactor : 0);
      const viewLeft = Math.max(0, centerX - viewW / 2);
      const viewTop = 836 - groundY / scale;
      return { isLandscape, u, scale, viewLeft, viewTop, groundY };
    }
  }, []);

  // Draw the 4 product card glasses after fonts + still are ready
  const paintCardGlasses = useCallback((stillImg: HTMLImageElement | null) => {
    HERO_TEAS.forEach((tea, idx) => {
      const c = cardCanvasRefs.current[idx];
      if (!c) return;
      if (stillImg) {
        renderCardGlassCanvas(c, stillImg, tea.tint, tea.glassLine1, tea.glassLine2, tea.labelColor);
      } else {
        renderFallbackGlassCanvas(c, tea.tint, tea.glassLine1, tea.glassLine2, tea.labelColor);
      }
    });
  }, []);

  useEffect(() => {
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => {
      paintCardGlasses(stillImgRef.current);
    });
  }, [paintCardGlasses]);

  // Decode frames centered around targetIdx so both forward AND backward scroll work cleanly
  const queueDecodeWindow = useCallback((centerIdx: number) => {
    const cache = bitmapCacheRef.current;
    const decoding = decodingSetRef.current;

    for (const [k, bmp] of cache.entries()) {
      if (Math.abs(k - centerIdx) > 36) {
        bmp.close();
        cache.delete(k);
      }
    }

    for (let dist = 0; dist <= 14; dist++) {
      const candidates = dist === 0 ? [centerIdx] : [centerIdx + dist, centerIdx - dist];
      for (const target of candidates) {
        if (target < 0 || target >= CLIP_FRAMES.length) continue;
        if (cache.has(target) || decoding.has(target)) continue;
        const blob = jpegFramesRef.current[target];
        if (!blob) continue;
        if (decoding.size >= 6) return;
        decoding.add(target);
        createImageBitmap(blob)
          .then((bmp) => {
            cache.set(target, bmp);
          })
          .catch(() => {})
          .finally(() => {
            decoding.delete(target);
          });
      }
    }
  }, []);

  // Load still, initialize WebGL, and silently cache clip frames for scroll scrubbing
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: BaskerWebGLRenderer | null = null;
    try {
      renderer = new BaskerWebGLRenderer(canvas);
      rendererRef.current = renderer;
    } catch {
      renderer = null;
    }

    const stillImg = new Image();
    stillImg.crossOrigin = 'anonymous';

    const init = async () => {
      try {
        await new Promise<void>((resolve, reject) => {
          stillImg.onload = () => resolve();
          stillImg.onerror = () => reject(new Error('Failed to load hero still'));
          stillImg.src = FIRST_FRAME_URL;
        });
        if (cancelled) return;
        stillImgRef.current = stillImg;
        setStillLoaded(true);

        if (renderer) {
          await renderer.loadMaskAndStill(stillImg);
        }
        if (document.fonts) {
          await document.fonts.ready;
        }
        if (cancelled) return;
        paintCardGlasses(stillImg);
        setAssetsReady(true);

        const rect = heroRef.current?.getBoundingClientRect();
        const w = rect?.width || window.innerWidth;
        const h = rect?.height || window.innerHeight;
        const layout = computeSceneLayout(w, h, 0);
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        renderer?.render({
          frameIndex: 0,
          leavingX: REST_GLASS_X,
          arrivingFilmedX: 3600,
          chamLeft: CHAMELEON_LEFT_X[0],
          chamRight: CHAMELEON_RIGHT_X[0],
          oldTint: HERO_TEAS[0].tint,
          newTint: HERO_TEAS[1].tint,
          viewLeft: layout.viewLeft,
          viewTop: layout.viewTop,
          viewScale: layout.scale,
          screenWidth: w,
          screenHeight: h,
          dpr,
          isRest: true,
        });
      } catch {
        if (!cancelled) {
          paintCardGlasses(null);
          setAssetsReady(true);
        }
      }
    };

    init();

    if (reducedMotion) {
      return () => {
        cancelled = true;
        renderer?.dispose();
      };
    }

    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.style.position = 'fixed';
    video.style.width = '1px';
    video.style.height = '1px';
    video.style.opacity = '0';
    video.style.pointerEvents = 'none';
    video.style.top = '-10px';
    video.style.left = '-10px';
    document.body.appendChild(video);

    const capCanvas = document.createElement('canvas');
    capCanvas.width = 1920;
    capCanvas.height = CROP_HEIGHT;
    const capCtx = capCanvas.getContext('2d', { willReadFrequently: false });

    const frameMap = new Map<number, number>();
    CLIP_FRAMES.forEach((clipNum, showIdx) => frameMap.set(clipNum, showIdx));

    const captureFrameAtIndex = (showIdx: number) => {
      if (!capCtx || jpegFramesRef.current[showIdx]) return;
      capCtx.drawImage(video, 0, CROP_TOP, 1920, CROP_HEIGHT, 0, 0, 1920, CROP_HEIGHT);
      capCanvas.toBlob(
        (blob) => {
          if (blob && !cancelled && !jpegFramesRef.current[showIdx]) {
            jpegFramesRef.current[showIdx] = blob;
            if (showIdx < 24) queueDecodeWindow(0);
          }
        },
        'image/jpeg',
        0.88
      );
    };

    let rvfcId: number | null = null;
    const onVideoFrame = (_now: number, meta: VideoFrameCallbackMetadata) => {
      if (cancelled) return;
      const clipNum = Math.round(meta.mediaTime * 25);
      const showIdx = frameMap.get(clipNum);
      if (showIdx !== undefined) {
        captureFrameAtIndex(showIdx);
      }
      if (!video.ended && !captureDoneRef.current) {
        rvfcId = video.requestVideoFrameCallback(onVideoFrame);
      }
    };

    const seekMissedFrames = async () => {
      for (let i = 0; i < CLIP_FRAMES.length; i++) {
        if (cancelled) return;
        if (jpegFramesRef.current[i]) continue;
        const targetTime = CLIP_FRAMES[i] / 25 + 0.004;
        try {
          await new Promise<void>((res) => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              res();
            };
            video.addEventListener('seeked', onSeeked);
            video.currentTime = targetTime;
          });
          if (cancelled) return;
          captureFrameAtIndex(i);
        } catch {
          // ignore
        }
      }
      captureDoneRef.current = true;
    };

    video.src = WALK_CLIP_URL;
    video.addEventListener('ended', () => {
      if (!cancelled) seekMissedFrames();
    });
    video.addEventListener('loadeddata', () => {
      if (cancelled) return;
      if ('requestVideoFrameCallback' in video) {
        rvfcId = (
          video as HTMLVideoElement & {
            requestVideoFrameCallback: (cb: (now: number, meta: VideoFrameCallbackMetadata) => void) => number;
          }
        ).requestVideoFrameCallback(onVideoFrame);
      }
      video.play().catch(() => seekMissedFrames());
    });

    return () => {
      cancelled = true;
      if (rvfcId !== null && 'cancelVideoFrameCallback' in video) {
        (video as HTMLVideoElement & { cancelVideoFrameCallback: (id: number) => void }).cancelVideoFrameCallback(rvfcId);
      }
      video.pause();
      video.src = '';
      video.remove();
      for (const bmp of bitmapCacheRef.current.values()) bmp.close();
      bitmapCacheRef.current.clear();
      renderer?.dispose();
    };
  }, [computeSceneLayout, paintCardGlasses, queueDecodeWindow, reducedMotion]);

  // Nearest decoded bitmap helper so scrubbing stays responsive even while caching
  const findNearestBitmap = useCallback((idx: number): { idx: number; bmp: ImageBitmap } | null => {
    const cache = bitmapCacheRef.current;
    const exact = cache.get(idx);
    if (exact) return { idx, bmp: exact };
    let bestKey = -1;
    let bestDist = Infinity;
    for (const k of cache.keys()) {
      const d = Math.abs(k - idx);
      if (d < bestDist) {
        bestDist = d;
        bestKey = k;
      }
    }
    if (bestKey >= 0) {
      const bmp = cache.get(bestKey);
      if (bmp) return { idx: bestKey, bmp };
    }
    return null;
  }, []);

  // Main 60fps scroll-scrubbing loop
  useEffect(() => {
    if (reducedMotion || !assetsReady) return;
    let rafId = 0;

    const tick = () => {
      const st = scrollStateRef.current;
      // Smoothly damp toward target scroll progress
      const diff = st.targetProgress - st.smoothProgress;
      st.smoothProgress = Math.abs(diff) < 0.0002 ? st.targetProgress : st.smoothProgress + diff * 0.14;

      const p = st.smoothProgress;
      const segFloat = Math.min(SEGMENTS - 0.0001, p * SEGMENTS);
      const fromTea = Math.floor(segFloat);
      const toTea = Math.min(HERO_TEAS.length - 1, fromTea + 1);
      const localSeg = p >= 0.9999 ? 1 : segFloat - fromTea;

      // Map segment to walk frame 0..147 with gentle landing pauses at each tea stop
      const walkNorm = smoothstep(0.06, 0.94, localSeg);
      const frameFloat = walkNorm * (CLIP_FRAMES.length - 1);
      const frameIdx = Math.round(frameFloat);
      const isRest = frameIdx <= 0 || frameIdx >= CLIP_FRAMES.length - 1;

      // Update scroll progress bar directly without React re-render
      if (scrollBarRef.current) {
        scrollBarRef.current.style.transform = `scaleX(${Math.max(0.04, p)})`;
      }

      // Queue decode around current frame
      queueDecodeWindow(frameIdx);

      // Upload best available decoded frame
      const near = findNearestBitmap(frameIdx);
      if (near && near.idx !== st.renderedFrameIdx && rendererRef.current) {
        rendererRef.current.uploadFrame(near.bmp);
        st.renderedFrameIdx = near.idx;
      }

      const heroEl = heroRef.current;
      const w = heroEl?.clientWidth || window.innerWidth;
      const h = heroEl?.clientHeight || window.innerHeight;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const layout = computeSceneLayout(w, h, frameIdx);

      const fromTeaObj = HERO_TEAS[fromTea];
      const toTeaObj = HERO_TEAS[toTea];

      // Backdrop smoothly interpolates across the walk (frames 12..118)
      const bgMix = smoothstep(12, 118, frameIdx);
      if (backdropRef.current) {
        const r = Math.round(mixNum(fromTeaObj.backdrop[0], toTeaObj.backdrop[0], bgMix));
        const g = Math.round(mixNum(fromTeaObj.backdrop[1], toTeaObj.backdrop[1], bgMix));
        const b = Math.round(mixNum(fromTeaObj.backdrop[2], toTeaObj.backdrop[2], bgMix));
        backdropRef.current.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
      }

      // Glass positions: at the end of a segment (localSeg ~1), arriving glass lands on REST_GLASS_X
      const leavingX = frameIdx >= CLIP_FRAMES.length - 1 ? -1500 : LEAVING_GLASS_X[frameIdx];
      const arrivingFilmedX = frameIdx <= 0 ? 3600 : ARRIVING_GLASS_X[frameIdx];
      const arrivingShownX = arrivingFilmedX < 2500 ? mapArrivingGlassX(arrivingFilmedX) : 3600;

      // Render WebGL scene
      rendererRef.current?.render({
        frameIndex: frameIdx,
        leavingX: frameIdx >= CLIP_FRAMES.length - 1 ? REST_GLASS_X : leavingX,
        arrivingFilmedX: frameIdx >= CLIP_FRAMES.length - 1 ? 3600 : arrivingFilmedX,
        chamLeft: CHAMELEON_LEFT_X[frameIdx],
        chamRight: CHAMELEON_RIGHT_X[frameIdx],
        oldTint: frameIdx >= CLIP_FRAMES.length - 1 ? toTeaObj.tint : fromTeaObj.tint,
        newTint: toTeaObj.tint,
        viewLeft: layout.viewLeft,
        viewTop: layout.viewTop,
        viewScale: layout.scale,
        screenWidth: w,
        screenHeight: h,
        dpr,
        isRest,
      });

      // Sync glass labels HTML pair when segment changes
      if (st.lastFromTea !== fromTea || st.lastToTea !== toTea) {
        st.lastFromTea = fromTea;
        st.lastToTea = toTea;
        setGlassPair({ from: fromTea, to: toTea });
      }

      const updateLabel = (el: HTMLDivElement | null, clipX: number, teaIdx: number, visible: boolean) => {
        if (!el) return;
        if (!visible || clipX < -220 || clipX > 2200) {
          el.style.opacity = '0';
          return;
        }
        const sx = (clipX - layout.viewLeft) * layout.scale;
        const sy = (392 - layout.viewTop) * layout.scale;
        el.style.opacity = '1';
        el.style.color = HERO_TEAS[teaIdx].labelColor;
        el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, 0) scale(${layout.scale})`;
      };

      if (frameIdx >= CLIP_FRAMES.length - 1) {
        updateLabel(labelLeaveRef.current, REST_GLASS_X, toTea, true);
        updateLabel(labelArriveRef.current, 3600, toTea, false);
      } else {
        updateLabel(labelLeaveRef.current, leavingX, fromTea, leavingX > -220 && leavingX < 2200);
        updateLabel(labelArriveRef.current, arrivingShownX, toTea, frameIdx > 0 && arrivingFilmedX < 2500);
      }

      // Sync product card smoothly as you scroll through each transition
      // Card swaps cleanly around localSeg 0.42 -> 0.72
      const swapNorm = smoothstep(0.42, 0.72, localSeg);
      const displayTea = swapNorm >= 0.5 ? toTea : fromTea;
      const quantizedSwap = Math.round(swapNorm * 40) / 40;

      if (st.lastCardTea !== displayTea || Math.abs(st.lastSwapNorm - quantizedSwap) >= 0.025) {
        st.lastCardTea = displayTea;
        st.lastSwapNorm = quantizedSwap;
        setActiveTeaIdx(displayTea);
        if (swapNorm > 0.02 && swapNorm < 0.98) {
          setPrevTeaIdx(displayTea === toTea ? fromTea : toTea);
          setCardBlend(swapNorm >= 0.5 ? (swapNorm - 0.5) * 2 : (0.5 - swapNorm) * 2);
        } else {
          setPrevTeaIdx(null);
          setCardBlend(1);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [assetsReady, computeSceneLayout, findNearestBitmap, queueDecodeWindow, reducedMotion]);

  // Clicking a tea dot scrolls the page smoothly directly to that tea's position
  const scrollToTea = (idx: number) => {
    if (reducedMotion || !trackRef.current) {
      setActiveTeaIdx(idx);
      setGlassPair({ from: idx, to: (idx + 1) % HERO_TEAS.length });
      if (backdropRef.current) {
        const c = HERO_TEAS[idx].backdrop;
        backdropRef.current.style.backgroundColor = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
      }
      if (rendererRef.current) {
        const heroEl = heroRef.current;
        const w = heroEl?.clientWidth || window.innerWidth;
        const h = heroEl?.clientHeight || window.innerHeight;
        const layout = computeSceneLayout(w, h, 0);
        rendererRef.current.render({
          frameIndex: 0,
          leavingX: REST_GLASS_X,
          arrivingFilmedX: 3600,
          chamLeft: CHAMELEON_LEFT_X[0],
          chamRight: CHAMELEON_RIGHT_X[0],
          oldTint: HERO_TEAS[idx].tint,
          newTint: HERO_TEAS[idx].tint,
          viewLeft: layout.viewLeft,
          viewTop: layout.viewTop,
          viewScale: layout.scale,
          screenWidth: w,
          screenHeight: h,
          dpr: Math.min(1.5, window.devicePixelRatio || 1),
          isRest: true,
        });
      }
      return;
    }

    const track = trackRef.current;
    const totalScrollable = Math.max(0, track.offsetHeight - window.innerHeight);
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const targetP = idx / SEGMENTS;
    window.scrollTo({
      top: trackTop + targetP * totalScrollable,
      behavior: 'smooth',
    });
  };

  const isLandscape = viewport.w >= viewport.h;
  const u = isLandscape
    ? Math.min(viewport.w / 1440, viewport.h / 860)
    : Math.min(viewport.w / 390, viewport.h / 760);

  const currentTea = HERO_TEAS[activeTeaIdx];
  const prevTea = prevTeaIdx !== null ? HERO_TEAS[prevTeaIdx] : null;
  const D = isLandscape ? 32 : 20;

  const handleBuyHero = (teaIdx: number, btnEl: HTMLElement | null) => {
    const tea = HERO_TEAS[teaIdx];
    const gCanvas = cardCanvasRefs.current[teaIdx];
    setDipKey((k) => k + 1);
    onAddHeroTea(tea.productId, gCanvas || btnEl, gCanvas);
  };

  const paraLines = [
    'بتلات وجذور وأوراق طبيعية',
    'منقوعة على البارد فوق الثلج:',
    'مرّر لأسفل وشاهد الحرباء تعبر',
    'ويتبدل لونها مع كل مشروب.',
  ];

  const baseGlassLayout = computeSceneLayout(viewport.w, viewport.h, 0);

  return (
    <div
      ref={trackRef}
      id="hero"
      className="relative w-full"
      style={{
        height: reducedMotion ? '100svh' : '420vh',
        minHeight: isLandscape ? '540px' : '640px',
      }}
    >
      <section
        ref={heroRef}
        className={`${reducedMotion ? 'relative' : 'sticky top-0'} w-full overflow-hidden select-none`}
        style={{
          height: '100svh',
          minHeight: isLandscape ? '520px' : '620px',
        }}
      >
        {/* Layer 0: Dynamic tea backdrop + diagonal studio lighting */}
        <div
          ref={backdropRef}
          className="absolute inset-0"
          style={{
            backgroundColor: `rgb(${currentTea.backdrop[0]}, ${currentTea.backdrop[1]}, ${currentTea.backdrop[2]})`,
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(60,20,0,0.09), rgba(255,255,255,0) 45%, rgba(255,255,255,0.14))',
            }}
          />
        </div>

        {/* Layer 1: WebGL Chameleon & Glasses Canvas */}
        <div className="intro-scene absolute inset-0 z-10 pointer-events-none">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="حرباء تسير مع التمرير من كوب شاي مثلج إلى الكوب التالي ويتغير لونها لتطابق نكهة كل شاي"
            className="w-full h-full block"
          />
          {!stillLoaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[#32100a]/60 font-medium text-sm">جارٍ تجهيز المشهد...</span>
            </div>
          )}
        </div>

        {/* Layer 1.5: Floating HTML glass labels tracking both glasses */}
        <div className="intro-scene absolute inset-0 z-[15] pointer-events-none overflow-hidden" aria-hidden="true">
          <div
            ref={labelLeaveRef}
            className="absolute top-0 left-0 text-center whitespace-nowrap will-change-transform"
            style={{
              color: HERO_TEAS[glassPair.from].labelColor,
              transform: `translate3d(${(REST_GLASS_X - baseGlassLayout.viewLeft) * baseGlassLayout.scale}px, ${(392 - baseGlassLayout.viewTop) * baseGlassLayout.scale}px, 0) translate(-50%, 0) scale(${baseGlassLayout.scale})`,
              width: '280px',
            }}
          >
            <div className="font-ruqaa font-bold text-[48px] leading-[1.08] drop-shadow-[0_2px_6px_rgba(30,10,0,0.22)]">
              <div>{HERO_TEAS[glassPair.from].glassLine1}</div>
              <div>{HERO_TEAS[glassPair.from].glassLine2}</div>
            </div>
            <div className="font-sans font-bold text-[30px] leading-[1.08] mt-[185px] opacity-95 drop-shadow-[0_1px_4px_rgba(30,10,0,0.2)]">
              <div>باسكر</div>
              <div>بروز</div>
            </div>
          </div>

          <div
            ref={labelArriveRef}
            className="absolute top-0 left-0 text-center whitespace-nowrap will-change-transform opacity-0"
            style={{ width: '280px' }}
          >
            <div className="font-ruqaa font-bold text-[48px] leading-[1.08] drop-shadow-[0_2px_6px_rgba(30,10,0,0.22)]">
              <div>{HERO_TEAS[glassPair.to].glassLine1}</div>
              <div>{HERO_TEAS[glassPair.to].glassLine2}</div>
            </div>
            <div className="font-sans font-bold text-[30px] leading-[1.08] mt-[185px] opacity-95 drop-shadow-[0_1px_4px_rgba(30,10,0,0.2)]">
              <div>باسكر</div>
              <div>بروز</div>
            </div>
          </div>
        </div>

        {/* Layer 2: Display Typography — Basker & Brews in Ruq'ah Calligraphy */}
        <h1 className="sr-only">باسكر بروز — شاي مثلج بالنقع البارد</h1>
        <div aria-hidden="true" className="absolute inset-0 z-20 pointer-events-none">
          {isLandscape ? (
            <>
              <div
                className="overflow-hidden absolute"
                style={{
                  left: `${Math.max(24, 52 * u)}px`,
                  top: `${Math.max(82, 128 * u)}px`,
                }}
              >
                <span
                  className="intro-title-1 block font-ruqaa font-bold text-[#32100a] leading-[0.98]"
                  style={{ fontSize: `${Math.max(58, Math.min(168, 146 * u))}px` }}
                >
                  باسكر
                </span>
              </div>

              <div
                className="overflow-hidden absolute"
                style={{
                  right: `${Math.max(24, 42 * u)}px`,
                  bottom: `${Math.max(24, 46 * u)}px`,
                }}
              >
                <span
                  className="intro-title-2 block font-ruqaa font-bold text-[#32100a] leading-[0.95]"
                  style={{ fontSize: `${Math.max(58, Math.min(168, 148 * u))}px` }}
                >
                  بروز
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="overflow-hidden absolute right-4 top-[78px]">
                <span
                  className="intro-title-1 block font-ruqaa font-bold text-[#32100a] leading-[0.98]"
                  style={{ fontSize: `${Math.max(56, 86 * u)}px` }}
                >
                  باسكر
                </span>
              </div>
              <div className="overflow-hidden absolute left-4 bottom-[164px]">
                <span
                  className="intro-title-2 block font-ruqaa font-bold text-[#32100a] leading-[0.95]"
                  style={{ fontSize: `${Math.max(56, 86 * u)}px` }}
                >
                  بروز
                </span>
              </div>
            </>
          )}
        </div>

        {/* Layer 2.5: Paragraph + View Menu CTA */}
        <div
          className="absolute z-30 flex flex-col items-start text-right"
          style={
            isLandscape
              ? {
                  right: `${Math.max(26, 46 * u)}px`,
                  top: `${Math.max(88, 128 * u)}px`,
                  maxWidth: `${Math.max(230, 320 * u)}px`,
                }
              : {
                  right: '16px',
                  left: '16px',
                  top: '168px',
                  maxWidth: '280px',
                }
          }
        >
          <p
            className="font-sans font-medium text-[#32100a]"
            style={{
              fontSize: isLandscape ? `${Math.max(13, 18.5 * u)}px` : `${Math.max(12.5, 14.5 * u)}px`,
              lineHeight: isLandscape ? 1.55 : 1.45,
            }}
          >
            {paraLines.map((line, i) => (
              <span
                key={line}
                className="intro-para-line block"
                style={{ animationDelay: `${350 + i * 70}ms` }}
              >
                {line}
              </span>
            ))}
          </p>

          <a
            href="#shop"
            className="intro-cta btn-basker-outline inline-flex items-center gap-4 border-2 font-bold whitespace-nowrap"
            style={{
              marginTop: isLandscape ? `${Math.max(14, 24 * u)}px` : '12px',
              height: isLandscape ? `${Math.max(38, 54 * u)}px` : '42px',
              paddingInline: isLandscape ? `${Math.max(18, 30 * u)}px` : '18px',
              borderRadius: isLandscape ? `${Math.max(14, 18 * u)}px` : '14px',
              fontSize: isLandscape ? `${Math.max(13, 18 * u)}px` : '14px',
            }}
          >
            <span>تصفح القائمة</span>
            <ArrowLeftIcon className="btn-arrow w-[22px] md:w-[26px] h-auto" />
          </a>
        </div>

        {/* Layer 3: Product Card + Scroll Flavor Selector */}
        <div
          className="intro-card absolute z-30"
          style={
            isLandscape
              ? {
                  left: `${Math.max(20, 44 * u)}px`,
                  bottom: `${Math.max(24, 42 * u)}px`,
                  width: `${Math.max(268, 356 * u)}px`,
                  height: `${Math.max(134, 184 * u)}px`,
                }
              : {
                  left: '12px',
                  right: '12px',
                  bottom: '20px',
                  height: '132px',
                }
          }
        >
          {/* Flavor selector + scroll progress strip */}
          <div
            className="flex items-center gap-2 mb-2.5 px-1"
            role="tablist"
            aria-label="اختيار نكهة الشاي أو التمرير"
          >
            {HERO_TEAS.map((tea, idx) => {
              const active = idx === activeTeaIdx;
              return (
                <button
                  key={tea.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={tea.cardTitle}
                  onClick={() => scrollToTea(idx)}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    active ? 'w-8 opacity-100' : 'w-2.5 opacity-55 hover:opacity-90'
                  }`}
                  style={{ backgroundColor: tea.swatchColor }}
                />
              );
            })}
            <span className="mr-auto text-[12px] font-bold text-[#32100a]/80 tabular-nums">
              {activeTeaIdx + 1} / {HERO_TEAS.length}
            </span>
          </div>

          {/* Stacked product cards tied smoothly to scroll */}
          <div className="relative w-full h-full">
            {HERO_TEAS.map((tea, idx) => {
              const isCurrent = idx === activeTeaIdx;
              const isPrev = prevTea && idx === prevTeaIdx;
              const visible = isCurrent || isPrev;

              const style: React.CSSProperties = !visible
                ? { opacity: 0, pointerEvents: 'none' }
                : isCurrent
                ? {
                    opacity: cardBlend,
                    transform: `translateY(${(1 - cardBlend) * D}px)`,
                  }
                : {
                    opacity: 1 - cardBlend,
                    transform: `translateY(${-cardBlend * D}px)`,
                    pointerEvents: 'none',
                  };

              return (
                <div
                  key={tea.id}
                  aria-hidden={!isCurrent}
                  className={`absolute inset-0 flex items-center gap-3 md:gap-4 rounded-[24px] md:rounded-[28px] bg-white/18 backdrop-blur-md border border-white/28 shadow-[0_12px_32px_rgba(50,16,10,0.08)] px-4 md:px-5 ${
                    isCurrent ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                  style={style}
                >
                  {/* Right column in RTL: Product text + Buy CTA */}
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2
                        className="font-ruqaa font-bold text-[#32100a] leading-tight truncate"
                        style={{
                          fontSize: isLandscape ? `${Math.max(18, 25 * u)}px` : '20px',
                        }}
                      >
                        {tea.cardTitle}
                      </h2>
                      <span
                        className="font-sans font-extrabold text-[#32100a] whitespace-nowrap tabular-nums shrink-0"
                        style={{
                          fontSize: isLandscape ? `${Math.max(13, 16 * u)}px` : '14px',
                        }}
                      >
                        {formatEGP(tea.priceEGP)}
                      </span>
                    </div>
                    <p
                      className="font-sans font-medium text-[#32100a]/82 truncate mt-0.5 mb-2.5"
                      style={{
                        fontSize: isLandscape ? `${Math.max(12, 15.5 * u)}px` : '12.5px',
                      }}
                    >
                      {tea.cardSub}
                    </p>
                    <button
                      type="button"
                      onClick={(e) => handleBuyHero(idx, e.currentTarget)}
                      className="btn-basker-primary w-full flex items-center justify-center gap-2 font-bold cursor-pointer whitespace-nowrap"
                      style={{
                        height: isLandscape ? `${Math.max(36, 48 * u)}px` : '40px',
                        borderRadius: isLandscape ? `${Math.max(14, 18 * u)}px` : '14px',
                        fontSize: isLandscape ? `${Math.max(13, 17 * u)}px` : '14px',
                      }}
                    >
                      <BasketIcon className="w-[18px] h-auto text-[#fff1de]" />
                      <span>اطلبها الآن</span>
                    </button>
                  </div>

                  {/* Left column in RTL: Tinted glass canvas */}
                  <div
                    className="shrink-0 flex items-center justify-center"
                    style={{
                      width: isLandscape ? '34%' : '26%',
                      height: '100%',
                    }}
                  >
                    <canvas
                      ref={(el) => {
                        cardCanvasRefs.current[idx] = el;
                      }}
                      key={isCurrent ? `glass-${idx}-${dipKey}` : `glass-${idx}`}
                      className={`w-auto object-contain drop-shadow-[0_8px_14px_rgba(50,16,10,0.2)] ${
                        isCurrent && dipKey > 0 ? 'animate-glass-dip' : ''
                      }`}
                      style={{
                        height: isLandscape ? `${Math.max(96, 146 * u)}px` : '96px',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Scroll Cue & Progress Bar */}
        {!reducedMotion && (
          <div className="hidden md:flex flex-col items-center gap-2 absolute bottom-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
            <span className="text-[13px] font-bold text-[#32100a]/80">
              اسحب لأسفل للتبديل بين النكهات والحرباء
            </span>
            <div className="w-[160px] h-[3px] rounded-full bg-[#32100a]/16 overflow-hidden">
              <div
                ref={scrollBarRef}
                className="w-full h-full bg-[#32100a] origin-right will-change-transform"
                style={{ transform: 'scaleX(0.04)' }}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
