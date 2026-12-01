"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "../LanguageProvider";
import { Rocket } from "./RocketOrbit";
import { playBlast, playLaunch, playRoar } from "./sfx";
import { SEA_ARMAGEDDON } from "./OceanBackground";

// Mascots under the hero photo: a cute green kaiju and a giant orange cat, both half in a little strip of sea, squabbling.
// Click (or tap) one: the cat hops with a "meow" and hearts, the kaiju sneezes a puff of bubbles.
// One 4.8 s loop, all in CSS (app/globals.css, "Sea battle"): the kaiju's spikes charge up and it puffs a blue
// beam, the cat winds up and bats it away with a paw, a little "pow" star pops, the kaiju flinches, repeat.
// Only transform and opacity animate.
// Releasing the hero photo (components/site/HeroPhoto) fires a "rocket-fire" event with a power level:
// the rocket flies in an arc from the orbit to the kaiju and blows up. "50" a small blast, "100" a big one,
// "ultimate" a nuclear blast: white flash, the page shakes, a mushroom cloud rises and the kaiju is blown sky-high.
// The kaiju has 150 HP: a "50" shot takes 50, a "100" shot 100, ULTIMATE takes it all. At 0 it is K.O., lies in
// the water for a few seconds, then rises again with full HP.

const DARK = "#1f2937";
const CAT = "#f4a259";
const CAT_STRIPE = "#d9803a";
const CREAM = "#fde7c8";
const PINK = "#ff9db0";

const SPIKES = ["M60 30 L 50 10 L 72 24 Z", "M47 52 L 28 40 L 53 40 Z", "M39 78 L 18 70 L 43 65 Z", "M34 104 L 14 100 L 36 91 Z"];

// Five kaiju take turns: each K.O. brings the next one up out of the water. Same drawing, new colours and a small
// extra each, so they cost nothing to load. `hp` varies a little so some fights last longer.
export const KAIJUS = [
    { name: "GODZILLA", hp: 150, body: "#5fb86a", shade: "#4a9c56", belly: "#d6f2bd", line: "#b9e09c", spike: "#9fe7de", iris: DARK },
    { name: "FROST KAIJU", hp: 150, body: "#7cc4ec", shade: "#5aa6d3", belly: "#e8f6ff", line: "#bfe3f7", spike: "#ffffff", iris: "#1e3a8a", extra: "frost" },
    { name: "LAVA KAIJU", hp: 200, body: "#e2603f", shade: "#b8442b", belly: "#ffd59a", line: "#f7b267", spike: "#ffd23f", iris: DARK, extra: "lava" },
    { name: "ROBO KAIJU", hp: 250, body: "#9aa5b1", shade: "#76818d", belly: "#d9dee4", line: "#b7c0c9", spike: "#60a5fa", iris: "#ef4444", extra: "robo" },
    { name: "GOLDEN KAIJU", hp: 300, body: "#e8b931", shade: "#c99a1c", belly: "#fff3c4", line: "#f5d978", spike: "#fff7d6", iris: DARK, extra: "crown" },
];

// Small add-ons drawn on top of the shared body
const EXTRAS = {
    frost: (
        <g stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round">
            <path d="M70 100 v14 M63 107 h14 M65 102 l10 10 M75 102 l-10 10" />
            <path d="M96 128 v10 M91 133 h10" />
        </g>
    ),
    lava: (
        <g stroke="#ffd23f" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.85">
            <path d="M40 112 l8 6 l-4 8 l8 6" />
            <path d="M70 44 l6 6 l-3 6" />
        </g>
    ),
    robo: (
        <g>
            <path d="M80 28 V 14" stroke="#76818d" strokeWidth="3" />
            <circle cx="80" cy="12" r="4" fill="#ef4444" />
            {[104, 124, 144].map((y) => (
                <circle key={y} cx="48" cy={y} r="2.4" fill="#5c6670" />
            ))}
            <rect x="64" y="108" width="20" height="10" rx="2" fill="#60a5fa" opacity="0.8" />
        </g>
    ),
    crown: (
        <g>
            <path d="M64 32 L 66 14 L 74 24 L 82 10 L 90 24 L 98 14 L 100 32 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="82" cy="24" r="2.6" fill="#ef4444" />
        </g>
    ),
};

const Kaiju = ({ v }) => (
    <svg className="kaiju" viewBox="0 0 150 160" aria-hidden="true">
        <g className="kaiju-body">
            <path d="M32 128 C 8 124 2 102 12 92 C 18 108 26 114 42 114 Z" fill={v.shade} />
            <g stroke={v.spike} strokeWidth="4" strokeLinejoin="round" fill={v.spike}>
                {SPIKES.map((d) => (
                    <path key={d} d={d} />
                ))}
            </g>
            {/* Brighter copy of the spikes that fades in while charging */}
            <g className="kaiju-charge" stroke="#e6fdff" strokeWidth="4" strokeLinejoin="round" fill="#e6fdff">
                {SPIKES.map((d) => (
                    <path key={d} d={d} />
                ))}
            </g>
            <ellipse cx="62" cy="120" rx="38" ry="44" fill={v.body} />
            <ellipse cx="74" cy="124" rx="20" ry="30" fill={v.belly} />
            <path d="M60 112 H 88 M58 124 H 90 M60 136 H 88" stroke={v.line} strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="82" cy="58" rx="34" ry="30" fill={v.body} />
            <ellipse cx="108" cy="67" rx="19" ry="13" fill={v.body} />
            <circle cx="121" cy="61" r="1.7" fill={DARK} />
            <circle cx="92" cy="48" r="7.5" fill="#fff" />
            <circle cx="94.5" cy="49" r="4.2" fill={v.iris} />
            <circle cx="96" cy="47.2" r="1.5" fill="#fff" />
            <path d="M83 37 L 100 42" stroke={DARK} strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="101" cy="63" rx="5" ry="3" fill={PINK} opacity="0.7" />
            <path d="M111 74 Q 119 82 128 72" stroke={DARK} strokeWidth="2.6" fill="#7b2d3a" strokeLinecap="round" />
            <path d="M115 76 L 117.5 80.5 L 120 77 Z" fill="#fff" />
            <path d="M88 96 C 101 91 111 95 109 104 C 101 107 94 105 88 102 Z" fill={v.body} />
            {v.extra && EXTRAS[v.extra]}
        </g>
    </svg>
);

const Cat = () => (
    <svg className="cat" viewBox="0 0 160 160" aria-hidden="true">
        <g className="cat-tail">
            <path d="M136 124 C 160 104 158 72 140 62" stroke={CAT} strokeWidth="13" strokeLinecap="round" fill="none" />
            <path d="M150 84 L 158 80 M152 98 L 160 96" stroke={CAT_STRIPE} strokeWidth="3" strokeLinecap="round" />
        </g>
        <ellipse cx="100" cy="128" rx="46" ry="40" fill={CAT} />
        <ellipse cx="92" cy="126" rx="22" ry="26" fill={CREAM} />
        <path d="M128 104 Q 136 112 132 122 M118 96 Q 128 102 128 112" stroke={CAT_STRIPE} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        {/* Ears */}
        <path d="M43 56 L 45 17 L 71 42 Z" fill={CAT} />
        <path d="M86 40 L 105 13 L 111 52 Z" fill={CAT} />
        <path d="M49 49 L 50 28 L 64 42 Z" fill={PINK} />
        <path d="M92 41 L 103 24 L 106 47 Z" fill={PINK} />
        <circle cx="76" cy="77" r="38" fill={CAT} />
        <path d="M69 40 L 71 53 M78 39 L 78 53 M87 41 L 85 53" stroke={CAT_STRIPE} strokeWidth="3" strokeLinecap="round" />
        {/* Determined squint, little nose, "w" mouth, whiskers */}
        <path d="M52 71 L 63 77 L 52 83" stroke={DARK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M95 71 L 84 77 L 95 83" stroke={DARK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <ellipse cx="57" cy="91" rx="6" ry="3.5" fill={PINK} opacity="0.65" />
        <ellipse cx="93" cy="91" rx="6" ry="3.5" fill={PINK} opacity="0.65" />
        <path d="M71 86 H 78 L 74.5 90 Z" fill="#ff7f9a" />
        <path d="M74.5 90 Q 71 95 66 92 M74.5 90 Q 78 95 83 92" stroke={DARK} strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M50 87 L 33 83 M50 92 L 33 94 M100 87 L 117 83 M100 92 L 117 94" stroke="#fff7ed" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
        {/* The swiping paw, pivoting at the shoulder */}
        <g className="cat-paw">
            <path d="M66 122 C 52 110 40 102 31 93" stroke={CAT} strokeWidth="17" strokeLinecap="round" fill="none" />
            <circle cx="29" cy="91" r="12" fill={CAT} />
            <ellipse cx="27" cy="95" rx="4.5" ry="3.4" fill={PINK} />
            <circle cx="22" cy="88" r="2.3" fill={PINK} />
            <circle cx="28" cy="85" r="2.3" fill={PINK} />
            <circle cx="34" cy="88" r="2.3" fill={PINK} />
        </g>
    </svg>
);

const Pow = () => (
    <svg className="battle-pow" viewBox="0 0 60 60" aria-hidden="true">
        <path
            d="M30 2 L 36 20 L 56 14 L 42 29 L 58 42 L 38 40 L 34 58 L 26 41 L 8 50 L 18 33 L 2 22 L 22 21 Z"
            fill="#fde047"
            stroke="#f97316"
            strokeWidth="2.5"
            strokeLinejoin="round"
        />
        <circle cx="30" cy="30" r="7" fill="#fff" />
    </svg>
);

// Pokes are found by position: a click that lands on a mascot and not on a link, button or field makes it react.
const INTERACTIVE = "a, button, input, textarea, select, label, summary, [role='button'], [role='menuitemradio']";
const REACT_MS = 1500;

function useMascotPokes(refs, onPoke) {
    useEffect(() => {
        const hit = (x, y, target) => {
            if (target instanceof Element && target.closest(INTERACTIVE)) return null;
            for (const [name, ref] of Object.entries(refs)) {
                const r = ref.current?.getBoundingClientRect();
                if (r && r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return name;
            }
            return null;
        };
        const onClick = (e) => {
            if (window.getSelection()?.toString()) return;
            const name = hit(e.clientX, e.clientY, e.target);
            if (name) onPoke(name);
        };
        // A pointer cursor over them, checked at most once a frame
        let frame = 0;
        const onMove = (e) => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => document.documentElement.classList.toggle("poke-cursor", !!hit(e.clientX, e.clientY, e.target)));
        };
        window.addEventListener("click", onClick);
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("click", onClick);
            window.removeEventListener("pointermove", onMove);
            document.documentElement.classList.remove("poke-cursor");
        };
    }, [refs, onPoke]);
}


export const ROCKET_FIRE = "rocket-fire";
// How long each level's rocket flies, and how long its blast plays
export const FLIGHT_MS = { 50: 700, 100: 850, ultimate: 1100 };
const HIT_MS = { 50: 1400, 100: 1700, ultimate: 3600 };
const ROCKET_WIDTH = { 50: 24, 100: 34, ultimate: 50 };
const DAMAGE = { 50: 50, 100: 100 };
// How long after the hit it falls (ULTIMATE waits for it to come down from the sky), stays down, and rises
const KO_DELAY_MS = { 50: 450, 100: 450, ultimate: 2300 };
const DOWN_MS = 3200;
const RISE_MS = 900;

// The kaiju's health bar: green, then yellow, then red; a pale trail shows the chunk just lost
function HealthBar({ hp, max, label }) {
    const ratio = hp / max;
    const tone = ratio > 0.5 ? "is-high" : ratio > 0.2 ? "is-mid" : "is-low";
    return (
        <div className={`hp ${tone}`}>
            <span className="hp-head">
                <span>{label}</span>
                <span className="tabular-nums">
                    {hp}/{max}
                </span>
            </span>
            <span className="hp-track">
                <span className="hp-trail" style={{ transform: `scaleX(${ratio})` }} />
                <span className="hp-fill" style={{ transform: `scaleX(${ratio})` }} />
            </span>
        </div>
    );
}

// Points along a curved flight from `from` to `to`, arching upward, with the heading at each point
function flightPath(from, to, steps = 16) {
    const lift = Math.max(70, Math.abs(to.x - from.x) * 0.45);
    const control = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift };
    const at = (t) => ({
        x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * control.x + t ** 2 * to.x,
        y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * control.y + t ** 2 * to.y,
    });
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        const p = at(t);
        const q = at(Math.min(1, t + 0.02));
        const r = at(Math.max(0, t - 0.02));
        const angle = (Math.atan2(q.y - r.y, q.x - r.x) * 180) / Math.PI + 90; // the drawing points up
        return { ...p, angle };
    });
}

// One rocket in flight, fixed on the screen so it can cross from the photo to the kaiju
function Missile({ from, to, level, onArrive }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const el = ref.current;
        const width = ROCKET_WIDTH[level];
        const height = width * 2.1;
        const frames = flightPath(from, to).map(({ x, y, angle }) => ({
            transform: `translate(${x - width / 2}px, ${y - height / 2}px) rotate(${angle}deg)`,
        }));
        const flight = el.animate(frames, { duration: FLIGHT_MS[level], easing: "cubic-bezier(0.45, 0, 0.75, 1)", fill: "forwards" });
        flight.onfinish = onArrive;
        return () => flight.cancel();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    // On <body>, so no transformed parent (the hero's entrance animation) can shift where it flies
    return createPortal(
        <div ref={ref} className={`missile missile--${level}`} style={{ width: ROCKET_WIDTH[level] }} aria-hidden="true">
            <Rocket />
        </div>,
        document.body
    );
}

// ULTIMATE: a white flash over the whole screen, and a mushroom cloud rising over the kaiju
function Nuke() {
    useEffect(() => {
        // The hero shakes with the blast
        const hero = document.getElementById("Home");
        const shake = hero?.animate(
            [
                { transform: "translate(0, 0)" },
                { transform: "translate(-7px, 4px)" },
                { transform: "translate(6px, -5px)" },
                { transform: "translate(-5px, -3px)" },
                { transform: "translate(4px, 5px)" },
                { transform: "translate(-2px, 1px)" },
                { transform: "translate(0, 0)" },
            ],
            { duration: 700, easing: "ease-out" }
        );
        return () => shake?.cancel();
    }, []);

    return (
        <>
            {createPortal(<div className="nuke-flash" aria-hidden="true" />, document.body)}
            <div className="nuke" aria-hidden="true">
                <span className="nuke-ground" />
                <span className="nuke-stem" />
                <span className="nuke-ring" />
                <span className="nuke-cap">
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                        <span key={i} className="nuke-puff" style={{ "--i": i }} />
                    ))}
                </span>
                <span className="nuke-fireball" />
            </div>
        </>
    );
}

export default function SeaBattle() {
    const { tx } = useLang();
    const kaijuRef = useRef(null);
    const catRef = useRef(null);
    const refs = useRef({ kaiju: kaijuRef, cat: catRef }).current;
    // Each poke bumps a counter, which remounts the reaction so it replays even on rapid clicks
    const [pokes, setPokes] = useState({ kaiju: 0, cat: 0 });
    const [active, setActive] = useState({ kaiju: false, cat: false });
    const timers = useRef({});

    const onPoke = useRef((name) => {
        setPokes((p) => ({ ...p, [name]: p[name] + 1 }));
        setActive((a) => ({ ...a, [name]: true }));
        clearTimeout(timers.current[name]);
        timers.current[name] = setTimeout(() => setActive((a) => ({ ...a, [name]: false })), REACT_MS);
    }).current;

    useMascotPokes(refs, onPoke);
    useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

    // Rockets fired from the hero photo, and the blast when one lands
    const [missiles, setMissiles] = useState([]);
    const [hit, setHit] = useState({ n: 0, level: "50", on: false });
    const hitTimer = useRef(0);
    const missileId = useRef(0);

    // Health, and the K.O. cycle: alive → down (at 0 HP) → rising (full HP again) → alive
    const [round, setRound] = useState(0);
    const kaiju = KAIJUS[round % KAIJUS.length];
    const roundRef = useRef(0);
    const [hp, setHp] = useState(KAIJUS[0].hp);
    const [ko, setKo] = useState("alive");
    const [damage, setDamage] = useState({ n: 0, amount: 0 });
    const hpRef = useRef(KAIJUS[0].hp);
    const koRef = useRef("alive");
    const koTimers = useRef([]);
    const setKoState = (state) => {
        koRef.current = state;
        setKo(state);
    };

    const land = useRef((level) => {
        playBlast(level);
        // ULTIMATE also wrecks the sea in the background for a few seconds
        if (level === "ultimate") window.dispatchEvent(new Event(SEA_ARMAGEDDON));
        setHit((h) => ({ n: h.n + 1, level, on: true }));
        clearTimeout(hitTimer.current);
        hitTimer.current = setTimeout(() => setHit((h) => ({ ...h, on: false })), HIT_MS[level]);

        // Already down: the rocket only splashes the water
        if (koRef.current !== "alive" || hpRef.current <= 0) return;
        const amount = level === "ultimate" ? hpRef.current : Math.min(DAMAGE[level], hpRef.current);
        hpRef.current -= amount;
        setHp(hpRef.current);
        setDamage((d) => ({ n: d.n + 1, amount }));
        if (hpRef.current > 0) return playRoar("hurt");

        koRef.current = "dying";
        const after = (ms, fn) => koTimers.current.push(setTimeout(fn, ms));
        after(KO_DELAY_MS[level], () => {
            playRoar("ko");
            setKoState("down");
        });
        // The next kaiju rises out of the water
        after(KO_DELAY_MS[level] + DOWN_MS, () => {
            roundRef.current += 1;
            const next = KAIJUS[roundRef.current % KAIJUS.length];
            hpRef.current = next.hp;
            setRound(roundRef.current);
            setHp(next.hp);
            playRoar("rise");
            setKoState("rising");
        });
        after(KO_DELAY_MS[level] + DOWN_MS + RISE_MS, () => setKoState("alive"));
    }).current;

    useEffect(() => () => koTimers.current.forEach(clearTimeout), []);

    useEffect(() => {
        const onFire = (event) => {
            const target = kaijuRef.current?.getBoundingClientRect();
            if (!target?.width) return;
            const level = FLIGHT_MS[event.detail?.power] ? event.detail.power : "50";
            playLaunch(level);
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return land(level);
            const from = event.detail?.from ?? { x: target.left, y: target.top - 200 };
            // Aim at the kaiju's head
            const to = { x: target.left + target.width * 0.6, y: target.top + target.height * 0.38 };
            const id = ++missileId.current;
            setMissiles((list) => [...list, { id, from, to, level }]);
        };
        window.addEventListener(ROCKET_FIRE, onFire);
        return () => {
            window.removeEventListener(ROCKET_FIRE, onFire);
            clearTimeout(hitTimer.current);
        };
    }, [land]);

    return (
        <div className={`battle ${ko === "down" ? "is-ko" : ""}`} aria-hidden="true">
            {/* A strip of sea for them to stand in */}
            <svg className="battle-sea" viewBox="0 0 300 40" preserveAspectRatio="none">
                <path d="M0 14 C 40 4 70 22 110 12 S 190 4 230 14 S 280 20 300 10 V 40 H 0 Z" />
            </svg>
            <div
                ref={kaijuRef}
                className={`battle-kaiju ${active.kaiju ? "is-poked" : ""} ${hit.on && ko === "alive" ? (hit.level === "ultimate" ? "is-nuked" : "is-hit") : ""} ${
                    ko === "down" ? "is-ko" : ko === "rising" ? "is-rising" : ""
                }`}
            >
                <HealthBar hp={hp} max={kaiju.hp} label={kaiju.name} />
                {damage.n > 0 && (
                    <span key={`dmg-${damage.n}`} className="hp-damage">
                        -{damage.amount}
                    </span>
                )}
                {ko === "down" && <span className="ko-badge">K.O.</span>}
                <Kaiju v={kaiju} />
                {hit.on && (
                    <div key={`hit-${hit.n}`} className={`mascot-react blast blast--${hit.level}`}>
                        <span className="blast-ring" />
                        <span className="blast-ring blast-ring--late" />
                        <svg className="blast-star" viewBox="0 0 60 60">
                            <path
                                d="M30 2 L 36 20 L 56 14 L 42 29 L 58 42 L 38 40 L 34 58 L 26 41 L 8 50 L 18 33 L 2 22 L 22 21 Z"
                                fill="#fde047"
                                stroke="#f97316"
                                strokeWidth="2.5"
                                strokeLinejoin="round"
                            />
                        </svg>
                        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                            <span key={i} className="blast-spark" style={{ "--a": `${i * 45}deg` }} />
                        ))}
                        <span className="mascot-say mascot-say--hit">
                            {hit.level === "ultimate" ? tx({ th: "อ๊ากกก!!", en: "AAARGH!!" }) : hit.level === "100" ? tx({ th: "โอ๊ยยย!", en: "OUCH!!" }) : tx({ th: "โอ๊ย!", en: "Ouch!" })}
                        </span>
                        {[0, 1, 2].map((i) => (
                            <span key={i} className="dizzy-star" style={{ "--i": i }}>
                                ★
                            </span>
                        ))}
                    </div>
                )}
                {active.kaiju && (
                    <div key={pokes.kaiju} className="mascot-react">
                        <span className="mascot-say mascot-say--kaiju">{tx({ th: "ฮัดชิ่ว!", en: "Achoo!" })}</span>
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                            <span key={i} className="sneeze-bubble" style={{ "--i": i }} />
                        ))}
                    </div>
                )}
            </div>
            <div className="battle-beam" />
            <Pow />
            <div ref={catRef} className={`battle-cat ${active.cat || hit.on ? "is-poked" : ""} ${ko === "down" ? "is-cheering" : ""}`}>
                <Cat />
                {ko === "down" && !active.cat ? (
                    <div className="mascot-react">
                        <span className="mascot-say mascot-say--cat mascot-say--win">{tx({ th: "ชนะแล้ว!", en: "We win!" })}</span>
                    </div>
                ) : (
                    hit.on &&
                    !active.cat && (
                        <div key={`cheer-${hit.n}`} className="mascot-react">
                            <span className="mascot-say mascot-say--cat">
                                {hit.level === "ultimate" ? tx({ th: "ว้าวว!!", en: "WHOA!!" }) : tx({ th: "เข้าเป้า!", en: "Bullseye!" })}
                            </span>
                        </div>
                    )
                )}
                {active.cat && (
                    <div key={pokes.cat} className="mascot-react">
                        <span className="mascot-say mascot-say--cat">{tx({ th: "เมี้ยว~!", en: "Meow~!" })}</span>
                        {[0, 1, 2].map((i) => (
                            <span key={i} className="cat-heart" style={{ "--i": i }}>
                                ♥
                            </span>
                        ))}
                    </div>
                )}
            </div>
            {/* Splash where the paw meets the beam */}
            <span className="battle-drop" style={{ "--dx": "-14px", "--dy": "-22px" }} />
            <span className="battle-drop" style={{ "--dx": "6px", "--dy": "-30px" }} />
            <span className="battle-drop" style={{ "--dx": "18px", "--dy": "-18px" }} />

            {hit.on && hit.level === "ultimate" && <Nuke key={`nuke-${hit.n}`} />}

            {missiles.map((m) => (
                <Missile
                    key={m.id}
                    from={m.from}
                    to={m.to}
                    level={m.level}
                    onArrive={() => {
                        setMissiles((list) => list.filter((x) => x.id !== m.id));
                        land(m.level);
                    }}
                />
            ))}
        </div>
    );
}
