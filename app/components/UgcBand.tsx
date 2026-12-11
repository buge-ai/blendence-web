'use client';

/**
 * UgcBand — vertical (9:16) creator loops drifting left to right.
 *
 * The cards are display-only. Posters are fetched only when a card is about to come
 * on screen (not with the page), videos load when a card scrolls on screen and play
 * only while visible; with reduced motion or data-saver only the posters show.
 * The drift pauses under the mouse, or while a finger rests on the band.
 *
 * "Save video" is kept out of reach: the video ignores the pointer (so right-click
 * and long-press never target it) and the context menu is off on the band. This
 * stops casual saving only; anything a browser can play can still be fetched.
 *
 * The list is repeated so one "set" is wider than the screen, and the set is
 * rendered twice so the translateX(-50%) loop has no seam.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Reveal, WordReveal } from '@/lib/motion';
import { useLanguage } from '@/lib/LanguageContext';
import { UGC_BASE, UGC_VIDEOS, ugcCaption, type UgcVideo } from '@/lib/ugcVideos';

const SPEED_PX_PER_SEC = 45;
const WAVE_PX = 14;
/* Enough cards per set to cover very wide screens (card + gap ≈ 232px). */
const MIN_CARDS_PER_SET = 15;

export default function UgcBand({ videos = UGC_VIDEOS }: { videos?: UgcVideo[] }) {
    const { t } = useLanguage();
    const copy = t.ugcBand;
    const bandRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const [held, setHeld] = useState(false);

    const reps = Math.max(1, Math.ceil(MIN_CARDS_PER_SET / videos.length));
    const set = Array.from({ length: reps }, () => videos).flat();
    const waveCycles = Math.max(1, Math.round(set.length / 5));

    /* Constant drift speed whatever the card size or count. */
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        const apply = () => {
            track.style.setProperty('--duration', `${(track.scrollWidth / 2 / SPEED_PX_PER_SEC).toFixed(1)}s`);
        };
        apply();
        const ro = new ResizeObserver(apply);
        ro.observe(track);
        return () => ro.disconnect();
    }, [set.length]);

    /* Posters: fetch a card's poster shortly before it comes on screen, not with the page.
       (A `poster` attribute in the HTML would download all of them as soon as the page opens.) */
    useEffect(() => {
        const band = bandRef.current;
        if (!band) return;
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const video = entry.target as HTMLVideoElement;
                    if (video.dataset.poster) video.poster = video.dataset.poster;
                    io.unobserve(video);
                });
            },
            { rootMargin: '200px 300px' },
        );
        band.querySelectorAll('video').forEach((v) => io.observe(v));
        return () => io.disconnect();
    }, [set.length]);

    /* Lazy-load and play only what is on screen. */
    useEffect(() => {
        const band = bandRef.current;
        if (!band) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
        if (reduced || saveData) return;

        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const video = entry.target as HTMLVideoElement;
                    video.dataset.visible = entry.isIntersecting ? '1' : '';
                    if (!entry.isIntersecting) {
                        video.pause();
                        return;
                    }
                    if (!video.src && video.dataset.src) video.src = video.dataset.src;
                    video.muted = true; // React does not reliably set the attribute
                    video.play().catch(() => {});
                });
            },
            { threshold: 0.15 },
        );
        band.querySelectorAll('video').forEach((v) => io.observe(v));
        return () => io.disconnect();
    }, [set.length]);

    return (
        <section className="ugc-band" aria-label={copy.regionLabel}>
            <div className="ugc-head">
                <Reveal className="eyebrow-row">
                    <span className="eyebrow">{copy.eyebrow}</span>
                </Reveal>
                <WordReveal as="h2" className="ugc-title font-display" text={copy.title} />
                <Reveal delay={0.12}>
                    <p className="ugc-sub">{copy.subtitle}</p>
                </Reveal>
            </div>

            <div
                ref={bandRef}
                className={`ugc-viewport${held ? ' is-held' : ''}`}
                onPointerDown={(e) => e.pointerType === 'touch' && setHeld(true)}
                onPointerUp={() => setHeld(false)}
                onPointerCancel={() => setHeld(false)}
                onPointerLeave={() => setHeld(false)}
                onContextMenu={(e) => e.preventDefault()}
            >
                <div ref={trackRef} className="ugc-track">
                    {[0, 1].map((copyIndex) =>
                        set.map((video, i) => {
                            const isRepeat = copyIndex > 0 || i >= videos.length;
                            const y = Math.sin((i / set.length) * Math.PI * 2 * waveCycles) * WAVE_PX;
                            return (
                                <figure
                                    key={`${copyIndex}-${i}`}
                                    className={`ugc-card${copyIndex > 0 ? ' is-clone' : ''}`}
                                    style={{ '--y': `${y.toFixed(1)}px` } as React.CSSProperties}
                                    aria-hidden={isRepeat || undefined}
                                >
                                    <video
                                        data-src={`${UGC_BASE}/${video.name}.mp4`}
                                        data-poster={`${UGC_BASE}/${video.name}.jpg`}
                                        aria-label={`${video.product} – ${copy.videoLabel}`}
                                        preload="none"
                                        muted
                                        loop
                                        playsInline
                                        disablePictureInPicture
                                        disableRemotePlayback
                                        controlsList="nodownload noremoteplayback"
                                    />
                                    {/* Only AI clips carry a tag (disclosure is mandatory); creator clips show none. */}
                                    {video.tag === 'ai' && <span className="ugc-tag">{copy.tagAi}</span>}
                                    <figcaption>
                                        {ugcCaption(video).line}
                                        <span className="ugc-sep" aria-hidden="true">|</span>
                                        {ugcCaption(video).name}
                                    </figcaption>
                                </figure>
                            );
                        }),
                    )}
                </div>
            </div>

            <style jsx>{`
                .ugc-band {
                    width: 100%;
                    overflow: hidden;
                    background: var(--surface-mist);
                    /* a bit tighter than other bands so head + cards fit one laptop screen */
                    padding: clamp(2.75rem, 5vw, 3.75rem) 0;
                }

                .ugc-head {
                    max-width: var(--container);
                    margin: 0 auto 1.75rem;
                    padding: 0 1.5rem;
                    text-align: center;
                }

                .ugc-head :global(.eyebrow-row) {
                    display: flex;
                    justify-content: center;
                }

                .ugc-head :global(.ugc-title) {
                    font-size: clamp(2rem, 3.6vw, 3rem);
                    color: var(--text-heading);
                    margin: 1.1rem auto 1rem;
                }

                .ugc-sub {
                    max-width: 34em;
                    margin: 0 auto;
                    font-size: 1.05rem;
                    line-height: 1.7;
                    color: var(--text-body);
                }

                .ugc-viewport {
                    /* no long-press callout, selection or drag-out */
                    -webkit-touch-callout: none;
                    -webkit-user-select: none;
                    user-select: none;
                    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 7%, #000 93%, transparent 100%);
                    mask-image: linear-gradient(90deg, transparent 0, #000 7%, #000 93%, transparent 100%);
                    padding: 34px 0;
                }

                .ugc-track {
                    --gap: clamp(12px, 1.3vw, 20px);
                    display: flex;
                    width: max-content;
                    gap: var(--gap);
                    padding-right: var(--gap);
                    animation: ugc-flow var(--duration, 78s) linear infinite;
                    will-change: transform;
                }

                /* Content travels left → right. */
                @keyframes ugc-flow {
                    from { transform: translateX(-50%); }
                    to { transform: translateX(0); }
                }

                /* Hover only for real mice: on touch screens :hover sticks and would freeze the band. */
                @media (hover: hover) {
                    .ugc-viewport:hover .ugc-track {
                        animation-play-state: paused;
                    }
                }

                .ugc-viewport.is-held .ugc-track {
                    animation-play-state: paused;
                }

                .ugc-card {
                    position: relative;
                    flex: 0 0 auto;
                    width: clamp(150px, 15vw, 212px);
                    aspect-ratio: 9 / 16;
                    margin: 0;
                    border-radius: 22px;
                    overflow: hidden;
                    isolation: isolate;
                    background: #dde7e9;
                    box-shadow: var(--shadow-soft);
                    transform: translateY(var(--y, 0));
                    transition: transform 0.5s var(--ease), box-shadow 0.5s var(--ease);
                }

                /* Subtle lift for mouse users; the card is not clickable. */
                @media (hover: hover) {
                    .ugc-card:hover {
                        transform: translateY(calc(var(--y, 0px) - 8px)) scale(1.035);
                        box-shadow: var(--shadow-float);
                        z-index: 2;
                    }
                }

                .ugc-card video {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                    pointer-events: none;
                }

                .ugc-card::after {
                    content: '';
                    position: absolute;
                    inset: auto 0 0 0;
                    height: 40%;
                    background: linear-gradient(to top, rgba(8, 28, 34, 0.6), transparent);
                    pointer-events: none;
                }

                .ugc-card figcaption {
                    position: absolute;
                    left: 14px;
                    right: 14px;
                    bottom: 13px;
                    z-index: 1;
                    color: #fff;
                    font-size: 0.78rem;
                    font-weight: 500;
                }

                .ugc-sep {
                    margin: 0 0.4em;
                    opacity: 0.6;
                }

                .ugc-tag {
                    position: absolute;
                    top: 12px;
                    left: 12px;
                    z-index: 1;
                    padding: 4px 8px;
                    border-radius: 999px;
                    background: rgba(255, 255, 255, 0.88);
                    color: var(--petrol-ink);
                    font-size: 0.6rem;
                    font-weight: 600;
                    letter-spacing: 0.06em;
                    text-transform: uppercase;
                }

                @media (max-width: 640px) {
                    .ugc-card {
                        width: 140px;
                        border-radius: 18px;
                    }

                    .ugc-viewport {
                        padding: 28px 0;
                    }
                }

                /* No automatic motion: a swipeable row of posters instead. */
                @media (prefers-reduced-motion: reduce) {
                    .ugc-viewport {
                        overflow-x: auto;
                        -webkit-mask-image: none;
                        mask-image: none;
                    }

                    .ugc-track {
                        animation: none;
                        padding-inline: 1.5rem;
                    }

                    .ugc-card.is-clone,
                    .ugc-card[aria-hidden='true'] {
                        display: none;
                    }
                }
            `}</style>
        </section>
    );
}
