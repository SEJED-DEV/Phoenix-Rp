"use client";

import { useEffect, useRef } from "react";

/**
 * Background video with a soft fade-in at start and fade-out near the end,
 * looping manually for a seamless transition.
 *
 * Expects /public/videos/hero-loop.mp4 (dark, text-free, silent) plus
 * /public/images/hero-poster.jpg for the first paint. If the video is
 * missing, the gradient fallback remains visible.
 */
export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const fadeDuration = 0.6; // seconds

    const tick = () => {
      const duration = video.duration;
      if (duration && Number.isFinite(duration)) {
        const t = video.currentTime;
        const remaining = duration - t;

        let opacity = 1;
        if (t < fadeDuration) {
          opacity = t / fadeDuration;
        } else if (remaining < fadeDuration) {
          opacity = Math.max(0, remaining / fadeDuration);
        }
        video.style.opacity = String(opacity);

        // Manual seamless loop: restart just before hard end.
        if (remaining <= 0.05) {
          video.currentTime = 0;
          void video.play().catch(() => {});
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    const onPlay = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };

    const onLoaded = () => {
      video.style.opacity = "0";
      void video.play().catch(() => {
        // Autoplay may be blocked; keep gradient fallback.
      });
    };

    video.addEventListener("play", onPlay);
    video.addEventListener("loadeddata", onLoaded);

    // If already ready (e.g. cached)
    if (video.readyState >= 2) onLoaded();

    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("loadeddata", onLoaded);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="hero-video-wrap" aria-hidden="true">
      <video
        ref={videoRef}
        className="hero-video"
        autoPlay
        muted
        playsInline
        preload="metadata"
        poster="/images/hero-poster.jpg"
        // Curated silent loop (dark, no burned-in titles). Full trailer kept outside public/.
        src="/videos/hero-loop.mp4"
      />
      <div className="hero-video-overlay" />
    </div>
  );
}
