"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLang } from "../LanguageProvider";
import RocketOrbit from "./RocketOrbit";
import { ROCKET_FIRE, FLIGHT_MS } from "./SeaBattle";
import { FiVolume2, FiVolumeX } from "react-icons/fi";
import { SFX_EVENT, isMuted, setMuted, startCharge } from "./sfx";

// Speaker button on the caption: turns the game sounds on or off (remembered between visits)
function SoundToggle() {
    const { tx } = useLang();
    const [muted, setState] = useState(false);
    useEffect(() => {
        const sync = () => setState(isMuted());
        sync();
        window.addEventListener(SFX_EVENT, sync);
        return () => window.removeEventListener(SFX_EVENT, sync);
    }, []);
    const label = muted ? tx({ th: "เปิดเสียง", en: "Sound on" }) : tx({ th: "ปิดเสียง", en: "Sound off" });
    return (
        <button
            type="button"
            onClick={() => setMuted(!muted)}
            aria-pressed={!muted}
            aria-label={label}
            title={label}
            className="absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-[5px] text-gray-400 transition-colors hover:bg-gray-100 hover:text-brand-700"
        >
            {muted ? <FiVolumeX className="h-4 w-4" /> : <FiVolume2 className="h-4 w-4" />}
        </button>
    );
}

// The hero photo is the launch button for the rocket orbiting it, aimed at the kaiju below (components/site/SeaBattle).
// Press and hold to charge; the caption turns into a power meter with three levels:
//   below 100%  → POWER 50   (a tap fires this too)
//   100%        → POWER 100  (bigger rocket, bigger blast)
//   keep holding at 100% until the red bar fills → ULTIMATE (huge rocket, a nuclear blast with a mushroom cloud)
// Let go and the rocket itself leaves the orbit and flies at the kaiju, then comes back.
// Charge progress is written straight to CSS variables (--charge, --ultra) every frame, so holding never re-renders
// React; only crossing a level changes state.

const FULL_MS = 1100;
const ULTIMATE_MS = 1300;
const RETURN_MS = 700;

const LEVEL_TEXT = {
    charging: { th: "กำลังชาร์จ…", en: "Charging…" },
    half: { th: "พลัง 50 · กดต่อ", en: "Power 50 · keep holding" },
    full: { th: "พลัง 100 · ค้างต่อเพื่อ ULTIMATE", en: "Power 100 · hold for ULTIMATE" },
    ultimate: { th: "ULTIMATE · ปล่อยเลย!", en: "ULTIMATE · let go!" },
};
const FIRE_TEXT = {
    50: { th: "ยิง! พลัง 50", en: "Fire! Power 50" },
    100: { th: "ยิง! พลัง 100", en: "Fire! Power 100" },
    ultimate: { th: "ULTIMATE!!!", en: "ULTIMATE!!!" },
};

export default function HeroPhoto() {
    const { tx, lang } = useLang();
    const [phase, setPhase] = useState("idle"); // idle | charging | half | full | ultimate | launch
    const [level, setLevel] = useState("50"); // the last shot: "50" | "100" | "ultimate"
    const [away, setAway] = useState(false); // the rocket is out hunting the kaiju
    const [shots, setShots] = useState(0);
    const rootRef = useRef(null);
    const captionRef = useRef(null);
    const percentRef = useRef(null);
    const frame = useRef(0);
    const start = useRef(0);
    const charge = useRef(0);
    const ultra = useRef(0);
    const stage = useRef("idle");
    const holding = useRef(false);
    const awayTimer = useRef(0);
    const stopHum = useRef(null);

    const setMeters = (c, u) => {
        charge.current = c;
        ultra.current = u;
        for (const el of [rootRef.current, captionRef.current]) {
            el?.style.setProperty("--charge", c.toFixed(3));
            el?.style.setProperty("--ultra", u.toFixed(3));
        }
        if (percentRef.current) percentRef.current.textContent = c < 1 ? `${Math.round(c * 100)}%` : u < 1 ? `ULT ${Math.round(u * 100)}%` : "MAX";
    };

    const enter = (next) => {
        if (stage.current === next) return;
        stage.current = next;
        setPhase(next);
    };

    const tick = useCallback(() => {
        const t = performance.now() - start.current;
        const c = Math.min(1, t / FULL_MS);
        const u = Math.min(1, Math.max(0, (t - FULL_MS) / ULTIMATE_MS));
        setMeters(c, u);
        enter(u >= 1 ? "ultimate" : c >= 1 ? "full" : c >= 0.5 ? "half" : "charging");
        if (u < 1) frame.current = requestAnimationFrame(tick);
    }, []);

    const begin = () => {
        if (holding.current || away) return;
        holding.current = true;
        start.current = performance.now();
        stopHum.current = startCharge(FULL_MS / 1000, ULTIMATE_MS / 1000);
        enter("charging");
        frame.current = requestAnimationFrame(tick);
    };

    // The rocket leaves the orbit from where it is right now and flies at the kaiju
    const fire = (shot) => {
        const r = rootRef.current?.querySelector(".rocket")?.getBoundingClientRect();
        const from = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
        window.dispatchEvent(new CustomEvent(ROCKET_FIRE, { detail: { power: shot, from } }));
        setLevel(shot);
        setShots((n) => n + 1);
        setAway(true);
        clearTimeout(awayTimer.current);
        awayTimer.current = setTimeout(() => setAway(false), FLIGHT_MS[shot] + RETURN_MS);
    };

    const finish = useCallback((cancelled = false) => {
        if (!holding.current) return;
        holding.current = false;
        cancelAnimationFrame(frame.current);
        stopHum.current?.();
        // Judged from the time held, not the last drawn frame, so a slow frame never costs a level
        const held = performance.now() - start.current;
        const shot = held >= FULL_MS + ULTIMATE_MS ? "ultimate" : held >= FULL_MS ? "100" : "50";
        setMeters(0, 0);
        if (cancelled) return enter("idle");
        fire(shot);
        enter("launch");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Let go anywhere on the page counts; a scroll gesture taking over cancels
    useEffect(() => {
        const up = () => finish(false);
        const cancel = () => finish(true);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", cancel);
        window.addEventListener("blur", cancel);
        return () => {
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", cancel);
            window.removeEventListener("blur", cancel);
            cancelAnimationFrame(frame.current);
            clearTimeout(awayTimer.current);
            stopHum.current?.();
        };
    }, [finish]);

    // The launch effects play once, then everything settles
    useEffect(() => {
        if (phase !== "launch") return;
        const timer = setTimeout(() => enter("idle"), level === "ultimate" ? 2600 : 1800);
        return () => clearTimeout(timer);
    }, [phase, shots, level]);

    const onKeyDown = (e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            begin();
        }
    };
    const onKeyUp = (e) => {
        if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            finish(false);
        }
    };

    const charging = ["charging", "half", "full", "ultimate"].includes(phase);
    const powered = phase === "full" || phase === "ultimate";
    const bigShot = phase === "launch" && level !== "50";

    return (
        <>
            <div
                ref={rootRef}
                role="button"
                tabIndex={0}
                aria-label={tx({ th: "กดค้างเพื่อชาร์จจรวด แล้วปล่อยเพื่อยิง", en: "Press and hold to charge the rocket, let go to fire" })}
                title={tx({ th: "กดค้างไว้เพื่อชาร์จ", en: "Press and hold to charge" })}
                onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    begin();
                }}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
                onContextMenu={(e) => e.preventDefault()}
                className={`hero-photo relative aspect-square w-[260px] cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-8 focus-visible:ring-offset-transparent rounded-full is-${phase} ${powered ? "is-powered" : ""}`}
                style={{ "--charge": 0, "--ultra": 0 }}
            >
                {/* Glow that grows with the charge; flares into an aura at 100%, red at ULTIMATE */}
                <div aria-hidden="true" className="power-glow" />
                {powered && (
                    <div aria-hidden="true" className={`power-aura ${phase === "ultimate" ? "power-aura--ultimate" : ""}`}>
                        {Array.from({ length: 10 }, (_, i) => (
                            <span key={i} className="power-spark" style={{ "--a": `${i * 36}deg`, "--d": `${(i % 3) * 0.12}s` }} />
                        ))}
                    </div>
                )}
                {bigShot && (
                    <div key={shots}>
                        <div aria-hidden="true" className="power-shock" />
                        <div aria-hidden="true" className="power-shock power-shock--late" />
                    </div>
                )}

                <div className="hero-photo-body absolute inset-0">
                    {/* Circle follows the accent colour */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full"
                        style={{ background: "radial-gradient(circle at 35% 30%, rgb(var(--b200)) 0%, rgb(var(--b400)) 55%, rgb(var(--b500)) 100%)" }}
                    />
                    {/* The cut-out photo rises out of the circle at the top, kept inside it at the bottom */}
                    <div className="absolute -top-10 inset-x-0 bottom-0 overflow-hidden rounded-b-full">
                        <Image
                            src="/assets/hero/dev3.png"
                            fill
                            priority
                            quality={85}
                            draggable={false}
                            className="pointer-events-none object-contain object-bottom"
                            alt="Saranphat Treepian"
                            sizes="260px"
                        />
                    </div>
                    {bigShot && <div key={`flash-${shots}`} aria-hidden="true" className="power-flash" />}
                </div>

                <RocketOrbit charging={charging} away={away} ultimate={phase === "ultimate"} />
            </div>

            {/* The caption doubles as the power meter while the photo is held */}
            <figcaption
                ref={captionRef}
                style={{ "--charge": 0, "--ultra": 0 }}
                className="relative mt-12 min-h-[58px] w-full rounded-xl border border-white/80 bg-white/75 px-9 py-2.5 text-center text-[14px] leading-snug text-gray-600 shadow-[0_6px_20px_-12px_rgba(16,21,31,0.3)]"
            >
                <span aria-hidden="true" className="absolute -top-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t border-white/80 bg-white/75" />
                <SoundToggle />
                {charging ? (
                    <span className="flex flex-col gap-1.5" aria-live="polite">
                        <span className="flex items-center justify-between font-mono text-[12px] font-bold uppercase tracking-wider">
                            <span className={phase === "ultimate" ? "charge-ultimate-text" : powered ? "charge-full-text" : "text-brand-700"}>{tx(LEVEL_TEXT[phase])}</span>
                            <span ref={percentRef} className="tabular-nums text-gray-500">
                                0%
                            </span>
                        </span>
                        {/* 0–100% fills the first three quarters; holding on fills the red ULTIMATE quarter */}
                        <span className="charge-track">
                            <span className="charge-fill" />
                            <span className="charge-ultra" />
                            <span className="charge-mark" style={{ left: "37.5%" }} />
                            <span className="charge-mark" style={{ left: "75%" }} />
                        </span>
                        <span className="relative block h-3 font-mono text-[10px] font-semibold leading-3 text-gray-400">
                            <span className="absolute left-0">0</span>
                            <span className="absolute left-[37.5%] -translate-x-1/2">50</span>
                            <span className="absolute left-[75%] -translate-x-1/2">100</span>
                            <span className={`absolute right-0 ${phase === "ultimate" ? "text-red-500" : ""}`}>ULT</span>
                        </span>
                    </span>
                ) : phase === "launch" ? (
                    <span className={`block py-1.5 font-mono text-[13px] font-bold uppercase tracking-wider ${level === "ultimate" ? "charge-ultimate-text" : "text-brand-700"}`}>
                        {tx(FIRE_TEXT[level])}
                    </span>
                ) : lang === "th" ? (
                    <span className="block py-1.5">กดค้างที่รูปเพื่อชาร์จ แล้วปล่อยยิง Godzilla</span>
                ) : (
                    <span className="block py-1.5">Press and hold the photo to charge, let go to hit Godzilla</span>
                )}
            </figcaption>
        </>
    );
}
