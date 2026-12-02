'use client';

/**
 * HowToSteps — "how is it prepared?" in three short silent videos, for visitors
 * who have never seen the product: 01 add the product, 02 mix, 03 drink.
 *
 * Each step plays its own playlist (one clip per video "set", see HOW_TO_SETS): when
 * a clip ends the next set's clip fades in, and after the last set it starts over.
 * The three steps are not synchronised — clip lengths differ, so they drift apart
 * on their own. A product with a single set just loops.
 *
 * Mirrors the home page's 01-02-03 triptych. Videos load only when on screen and
 * play only while visible (posters only with reduced motion / data saver), are
 * not saveable (pointer-events off, no context menu), and below 768px the three
 * panels become a snap-scroller.
 *
 * NOTE: classes handed to Reveal / WordReveal never get the styled-jsx scope hash,
 * so they are styled as :global() descendants of a scoped plain-DOM parent.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Reveal, WordReveal } from '@/lib/motion';
import { useLanguage } from '@/lib/LanguageContext';
import { HOW_TO_BASE, HOW_TO_COPY_KEY, howToSteps, type HowToProduct } from '@/lib/ugcVideos';

/** One step's playlist: two stacked videos, the next clip is preloaded in the hidden one. */
function StepPlayer({ clips, label }: { clips: string[]; label: string }) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const refs = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
    const [front, setFront] = useState(0);
    const key = clips.join('|');
    const url = (name: string) => `${HOW_TO_BASE}/${name}.mp4`;

    useEffect(() => {
        const wrap = wrapRef.current;
        const [a, b] = [refs[0].current, refs[1].current];
        if (!wrap || !a || !b) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
        if (reduced || saveData) return;

        const els = [a, b];
        const n = clips.length;
        const st = { cur: 0, front: 0, started: false };
        const load = (el: HTMLVideoElement, k: number) => {
            const name = clips[k % n];
            if (el.dataset.clip === name) {
                el.currentTime = 0;
                return;
            }
            el.dataset.clip = name;
            el.preload = 'auto';
            el.src = url(name);
        };

        const onEnded = (e: Event) => {
            if (n < 2 || e.currentTarget !== els[st.front]) return;
            const ended = els[st.front];
            const next = 1 - st.front;
            els[next].currentTime = 0;
            els[next].play().catch(() => {});
            st.front = next;
            st.cur = (st.cur + 1) % n;
            setFront(next);
            // after the fade, get the video that just ended ready for the clip that follows
            window.setTimeout(() => load(ended, st.cur + 1), 600);
        };
        els.forEach((el) => el.addEventListener('ended', onEnded));

        const io = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) {
                    els.forEach((el) => el.pause());
                    return;
                }
                if (!st.started) {
                    st.started = true;
                    load(els[0], 0);
                    if (n > 1) load(els[1], 1);
                }
                const current = els[st.front];
                current.muted = true; // React does not reliably set the attribute
                current.play().catch(() => {});
            },
            { threshold: 0.35 },
        );
        io.observe(wrap);
        return () => {
            io.disconnect();
            els.forEach((el) => el.removeEventListener('ended', onEnded));
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return (
        <div ref={wrapRef} className="layers">
            {[0, 1].map((i) => (
                <video
                    key={i}
                    ref={refs[i]}
                    className={`layer${front === i ? ' on' : ''}`}
                    poster={i === 0 ? `${HOW_TO_BASE}/${clips[0]}.jpg` : undefined}
                    aria-label={label}
                    aria-hidden={i === 1 || undefined}
                    preload="none"
                    muted
                    loop={clips.length === 1}
                    playsInline
                    disablePictureInPicture
                    disableRemotePlayback
                    controlsList="nodownload noremoteplayback"
                />
            ))}
            <style jsx>{`
                .layers {
                    position: absolute;
                    inset: 0;
                }

                .layer {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                    pointer-events: none;
                    opacity: 0;
                    transition: opacity 0.35s ease;
                }

                .layer.on {
                    opacity: 1;
                }
            `}</style>
        </div>
    );
}

export default function HowToSteps({ product }: { product: HowToProduct }) {
    const { t } = useLanguage();
    const copy = t.howTo;
    const steps = howToSteps(product);
    const own = (copy.products as Record<string, { name: string; note?: string }>)[HOW_TO_COPY_KEY[product]];
    const fill = (text: string) => text.replace('{product}', own.name);

    return (
        <section className="howto" aria-labelledby="howto-title">
            <div className="howto-inner">
                <div className="howto-head">
                    <Reveal className="eyebrow-row">
                        <span className="eyebrow">{copy.eyebrow}</span>
                    </Reveal>
                    <WordReveal as="h2" className="howto-title font-display" text={copy.title} />
                </div>

                <div className="howto-steps" onContextMenu={(e) => e.preventDefault()}>
                    {copy.steps.map((step, i) => (
                        <figure key={step.title} className="step">
                            <div className="frame">
                                <StepPlayer clips={steps[i]} label={`${fill(step.title)} – ${copy.videoLabel}`} />
                            </div>
                            <figcaption>
                                <span className="num">{String(i + 1).padStart(2, '0')}</span>
                                <h3>{fill(step.title)}</h3>
                                <p>{fill(step.text)}</p>
                            </figcaption>
                        </figure>
                    ))}
                </div>

                {own.note && <p className="howto-note">{own.note}</p>}
                <p className="howto-credit">{copy.credit}</p>
            </div>

            <style jsx>{`
                .howto {
                    width: 100%;
                    background: var(--surface);
                    border-top: 1px solid var(--hairline);
                }

                .howto-inner {
                    max-width: 900px;
                    margin: 0 auto;
                    padding: clamp(3rem, 6vw, 4.5rem) 2rem;
                }

                .howto-head {
                    text-align: center;
                    margin-bottom: clamp(1.75rem, 4vw, 2.75rem);
                }

                .howto-head :global(.eyebrow-row) {
                    display: flex;
                    justify-content: center;
                }

                .howto-head :global(.howto-title) {
                    font-size: clamp(2rem, 3.6vw, 3rem);
                    color: var(--text-heading);
                    margin: 1.1rem 0 0;
                }

                .howto-steps {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: clamp(1rem, 2.4vw, 2rem);
                    -webkit-touch-callout: none;
                    -webkit-user-select: none;
                    user-select: none;
                }

                .step {
                    margin: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }

                .frame {
                    position: relative;
                    aspect-ratio: 9 / 16;
                    border-radius: var(--radius-lg);
                    overflow: hidden;
                    background: var(--surface-mist);
                    box-shadow: var(--shadow-soft);
                    isolation: isolate;
                }

                figcaption {
                    display: flex;
                    flex-direction: column;
                    gap: 0.45rem;
                }

                /* Number on a hairline — same thread as the home page triptych. */
                .num {
                    display: flex;
                    align-items: center;
                    gap: 0.7rem;
                    font-family: var(--font-display-family);
                    font-size: 0.78rem;
                    font-weight: 600;
                    letter-spacing: 0.12em;
                    color: var(--theme, var(--turquoise-deep));
                    font-variant-numeric: tabular-nums;
                }

                .num::after {
                    content: '';
                    flex: 1;
                    height: 1px;
                    background: var(--hairline);
                }

                figcaption h3 {
                    margin: 0;
                    font-size: clamp(1.05rem, 1.5vw, 1.2rem);
                    font-weight: 600;
                    letter-spacing: -0.01em;
                    color: var(--text-heading);
                }

                figcaption p {
                    margin: 0;
                    font-size: 0.95rem;
                    line-height: 1.6;
                    color: var(--text-body);
                }

                .howto-note {
                    margin: clamp(1.75rem, 4vw, 2.5rem) auto 0;
                    max-width: 36em;
                    text-align: center;
                    font-size: 1rem;
                    line-height: 1.65;
                    color: var(--text-body);
                }

                .howto-credit {
                    margin: 0.6rem auto 0;
                    text-align: center;
                    font-size: 0.78rem;
                    color: var(--text-muted);
                }

                /* Below 768px: a snap-scroller with a peek of the next step. */
                @media (max-width: 768px) {
                    .howto-inner {
                        padding-left: 0;
                        padding-right: 0;
                    }

                    .howto-head,
                    .howto-note,
                    .howto-credit {
                        padding: 0 1.25rem;
                    }

                    .howto-note {
                        margin-top: 0.25rem;
                    }

                    .howto-steps {
                        display: flex;
                        gap: 1rem;
                        overflow-x: auto;
                        scroll-snap-type: x mandatory;
                        -webkit-overflow-scrolling: touch;
                        scrollbar-width: none;
                        /* overflow-x:auto forces overflow-y to auto, so block padding keeps the shadow unclipped */
                        padding: 0.5rem 1.25rem 1.5rem;
                    }

                    .howto-steps::-webkit-scrollbar {
                        display: none;
                    }

                    .step {
                        flex: 0 0 64%;
                        max-width: 280px;
                        scroll-snap-align: center;
                    }
                }
            `}</style>
        </section>
    );
}
