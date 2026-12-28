// app/dashboard/settings/id-card/IdCardClient.jsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DashboardMenu from "@/app/components/layout/DashboardMenu";
import Link from "next/link";
import {
  FaArrowLeft,
  FaPrint,
  FaSearch,
  FaCheckSquare,
  FaSquare,
  FaTrash,
  FaPlus,
  FaTimes,
  FaSpinner,
} from "react-icons/fa";
import { IoIdCardOutline } from "react-icons/io5";
import Logo from "@/app/assets/logo/Careerclublogo.png";

/* ------------------------------------------------------------------ */
/*  Palette                                                            */
/* ------------------------------------------------------------------ */
const C = {
  slate: "#3D444C",
  cream: "#E7E3D8",
  gold: "#D3A16D",
  rust: "#994D35",
  white: "#FFFFFF",
};

/* ------------------------------------------------------------------ */
/*  Card sizes — extend this array to add more sizes later             */
/*  width / height are in INCHES (portrait orientation)                */
/* ------------------------------------------------------------------ */
const CARD_SIZES = [
  { id: "3.25x2", label: "3.25 × 2 in", width: 2, height: 3.25 },
  { id: "3.88x2.63", label: "3.88 × 2.63 in", width: 2.63, height: 3.88 },
];

// Reference design canvas (used to compute scale factor)
const BASE_W = 320;
const BASE_H = 500;

/* ------------------------------------------------------------------ */
function prettyRole(role = "") {
  return role
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bOf\b/g, "of")
    .replace(/\bAnd\b/g, "and")
    .replace(/\bBcs\b/gi, "BCS")
    .replace(/\bIt\b/gi, "IT");
}

/* ------------------------------------------------------------------ */
/*  Real Code128 barcode                                               */
/* ------------------------------------------------------------------ */
const CODE128_PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];

function encodeCode128B(value) {
  const safe = String(value || "").replace(/[^\x20-\x7E]/g, "");
  const START_B = 104;
  const STOP = 106;
  const codes = [START_B];
  for (let i = 0; i < safe.length; i++) codes.push(safe.charCodeAt(i) - 32);
  let sum = START_B;
  for (let i = 0; i < safe.length; i++) sum += (safe.charCodeAt(i) - 32) * (i + 1);
  codes.push(sum % 103);
  codes.push(STOP);
  const widths = [];
  codes.forEach((c) => {
    const pat = CODE128_PATTERNS[c] || "212222";
    for (let i = 0; i < pat.length; i++) widths.push(Number(pat[i]));
  });
  return widths;
}

function Code128Barcode({ value = "", height = 38, width = 175 }) {
  const svgRef = useRef(null);
  const [usedJsBarcode, setUsedJsBarcode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mod = await import("jsbarcode");
        const JsBarcode = mod.default || mod;
        if (!cancelled && svgRef.current) {
          JsBarcode(svgRef.current, String(value || "ACC-0000"), {
            format: "CODE128B",
            width: 1.4,
            height,
            displayValue: false,
            margin: 0,
            lineColor: C.slate,
            background: "transparent",
          });
          setUsedJsBarcode(true);
        }
      } catch {
        if (!cancelled) setUsedJsBarcode(false);
      }
    })();
    return () => { cancelled = true; };
  }, [value, height]);

  const fallback = useMemo(() => {
    const safe = String(value || "ACC-0000");
    const widths = encodeCode128B(safe);
    const totalUnits = widths.reduce((a, b) => a + b, 0);
    const unit = width / totalUnits;
    const rects = [];
    let x = 0;
    widths.forEach((w, i) => {
      const barW = w * unit;
      if (i % 2 === 0) {
        rects.push(<rect key={i} x={x} y={0} width={barW} height={height} fill={C.slate} />);
      }
      x += barW;
    });
    return rects;
  }, [value, width, height]);

  return (
    <svg ref={svgRef} width={width} height={height} role="img"
      aria-label={`Barcode ${value}`} style={{ display: "block" }}>
      {!usedJsBarcode && fallback}
    </svg>
  );
}

function BarcodeSVG(props) {
  return <Code128Barcode {...props} />;
}

/* ------------------------------------------------------------------ */
function DotGrid({ rows = 3, cols = 4, size = 4, gap = 8, color = C.slate }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap }}>
      {Array.from({ length: rows * cols }).map((_, i) => (
        <span key={i} style={{ width: size, height: size, borderRadius: "50%", background: color }} />
      ))}
    </div>
  );
}

function WavyAccent({ opacity = 0.35 }) {
  return (
    <svg viewBox="0 0 400 220" preserveAspectRatio="none"
      style={{ position: "absolute", left: 0, right: 0, bottom: 0, width: "100%", height: "45%", opacity, pointerEvents: "none" }}>
      {Array.from({ length: 9 }).map((_, i) => (
        <path key={i}
          d={`M0 ${140 + i * 7} C 80 ${110 + i * 7}, 160 ${175 + i * 7}, 240 ${140 + i * 7} S 360 ${100 + i * 7}, 400 ${140 + i * 7}`}
          fill="none" stroke={C.gold} strokeWidth="0.7" />
      ))}
    </svg>
  );
}

function BackgroundTexture() {
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `radial-gradient(${C.gold}55 1px, transparent 1px), radial-gradient(${C.slate}22 1px, transparent 1px)`,
          backgroundSize: "18px 18px, 26px 26px",
          backgroundPosition: "0 0, 9px 9px",
          opacity: 0.35,
          pointerEvents: "none",
        }}
      />
      <WavyAccent opacity={0.22} />
    </>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none py-1 group">
      <span style={{ color: C.rust }}>
        {checked ? <FaCheckSquare /> : <FaSquare style={{ color: "#b5b5b5" }} />}
      </span>
      <input type="checkbox" className="hidden" checked={checked} onChange={onChange} />
      <span className="text-sm transition-colors group-hover:opacity-80" style={{ color: C.slate }}>
        {label}
      </span>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/*  Card shell — sharp corners, white bg, stretches to fill            */
/* ------------------------------------------------------------------ */
function CardShell({ children, size }) {
  const cssW = size.width * 96;
  const cssH = size.height * 96;
  const scaleX = cssW / BASE_W;
  const scaleY = cssH / BASE_H;

  return (
    <div
      className="id-card-face relative overflow-hidden shrink-0"
      style={{
        width: `${cssW}px`,
        height: `${cssH}px`,
        backgroundColor: C.white,
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
        border: `1px solid ${C.gold}`,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: BASE_W,
          height: BASE_H,
          transformOrigin: "top left",
          transform: `scale(${scaleX}, ${scaleY})`,
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: C.white }} />
        <BackgroundTexture />
        <div style={{ position: "absolute", inset: 0 }}>{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Card Front                                                         */
/* ------------------------------------------------------------------ */
function CardFront({ user, fields, texts, size }) {
  return (
    <CardShell size={size}>
      {/* HEADER */}
      <div
        style={{
          position: "absolute",
          top: 14,
          left: 0,
          right: 0,
          height: 66,
          display: "flex",
          alignItems: "center",
          padding: "0 18px",
        }}
      >
        <div style={{ width: 52, flexShrink: 0 }}>
          {fields.logo && (
            <img src={Logo.src} alt="Club logo"
              style={{ height: 44, width: 44, objectFit: "contain",
                WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }} />
          )}
        </div>

        <div style={{ flex: 1, textAlign: "center", lineHeight: 1.15 }}>
          {fields.heading && (
            <div style={{ color: C.slate, fontWeight: 900, fontSize: 16, letterSpacing: 0.5,
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {texts.heading}
            </div>
          )}
          {fields.subHeading && (
            <div style={{ color: C.rust, fontWeight: 700, fontSize: 9.5, marginTop: 2,
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {texts.subHeading}
            </div>
          )}
        </div>

        <div style={{ width: 52, flexShrink: 0 }} />
      </div>

      {/* Slate band + dividers */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 118, height: 64, background: C.slate }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 184, height: 1, background: C.gold }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 188, height: 2, background: C.rust }} />

      {/* Photo */}
      {fields.photo && (
        <div
          style={{
            position: "absolute", top: 86, left: "50%", transform: "translateX(-50%)",
            width: 134, height: 134, borderRadius: "50%",
            background: C.white, border: `3px solid ${C.white}`,
            boxShadow: `0 0 0 2px ${C.slate}, 0 4px 10px rgba(0,0,0,0.15)`,
            overflow: "hidden",
          }}
        >
          {user.profilePicture ? (
            <img src={user.profilePicture} alt={user.fullName}
              style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: 44, fontWeight: 800, color: C.rust, background: "#fff" }}>
              {(user.fullName || "?").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      )}

      {/* Name — single line with ellipsis */}
      {fields.name && (
        <div style={{ position: "absolute", top: 238, left: 0, right: 0, textAlign: "center", padding: "0 18px" }}>
          <div
            style={{
              color: C.slate, fontWeight: 800, fontSize: 18, letterSpacing: 0.1, lineHeight: 1.15,
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}
            title={user.fullName}
          >
            {user.fullName}
          </div>
        </div>
      )}

      {/* Role — compact pill */}
      {fields.designation && (
        <div style={{
          position: "absolute", top: 284, left: 0, right: 0,
          display: "flex", justifyContent: "center", padding: "0 16px",
        }}>
          <div style={{
            background: C.rust, color: "#fff",
            fontWeight: 800, fontSize: 10, letterSpacing: 0.3,
            lineHeight: 1.15, padding: "5px 12px", borderRadius: 4,
            maxWidth: 270, textAlign: "center", textTransform: "uppercase",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }} title={prettyRole(user.role)}>
            {prettyRole(user.role)}
            {user.executiveBranch ? ` · ${user.executiveBranch}` : ""}
          </div>
        </div>
      )}

      {/* Info */}
      <div style={{ position: "absolute", top: 334, left: 30, right: 24 }}>
        {fields.studentId && <InfoRow label="College ID" value={user.studentId} />}
        {fields.membershipId && <InfoRow label="Membership ID" value={user.membershipId || "—"} />}
        {fields.department && <InfoRow label="Department" value={user.department} />}
        {fields.classOrYear && <InfoRow label="Class / Year" value={user.classOrYear} />}
        {fields.session && <InfoRow label="Session" value={user.session} />}
        {fields.collegeName && <InfoRow label="College" value={user.collegeName} />}
        {fields.bloodGroup && <InfoRow label="Blood Group" value={user.bloodGroup} />}
      </div>

      {/* FRONT BARCODE — membership/student id */}
      {fields.barcode && (
        <div style={{ position: "absolute", bottom: 22, left: 22 }}>
          <BarcodeSVG value={user.membershipId || user.studentId || user._id} width={175} height={38} />
        </div>
      )}

      {/* Bottom-right dots */}
      <div style={{ position: "absolute", bottom: 22, right: 22 }}>
        <DotGrid rows={3} cols={4} size={4} gap={8} color={C.rust} />
      </div>

      {fields.customNote && (
        <div style={{ position: "absolute", bottom: 78, left: 22, right: 22, fontStyle: "italic",
          fontSize: 8.5, color: C.rust, textAlign: "left", whiteSpace: "nowrap",
          overflow: "hidden", textOverflow: "ellipsis" }}>
          {texts.customNote}
        </div>
      )}
    </CardShell>
  );
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div style={{ display: "flex", alignItems: "flex-start", color: C.slate,
      fontSize: 11, lineHeight: "16px", marginBottom: 2 }}>
      <span style={{ fontWeight: 800, width: 92, flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: 700, marginRight: 5, flexShrink: 0 }}>:</span>
      <span style={{
        fontWeight: 500, display: "-webkit-box", WebkitLineClamp: 2,
        WebkitBoxOrient: "vertical", overflow: "hidden", wordBreak: "break-word",
      }} title={value}>
        {value}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Card Back                                                          */
/* ------------------------------------------------------------------ */
function CardBack({ user, fields, texts, size }) {
  return (
    <CardShell size={size}>
      <div style={{ position: "absolute", top: 20, left: 20 }}>
        <DotGrid rows={3} cols={4} size={4} gap={8} color={C.rust} />
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 78, height: 66, background: C.slate }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 146, height: 1, background: C.gold }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, height: 2, background: C.rust }} />

      {/* BACK BARCODE — College ID inside the slate band (white bars) */}
      {fields.barcodeBack && (
        <div
          style={{
            position: "absolute",
            left: 40,
            right: 40,
            top: 78 + 10,
            height: 46,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#fff",
            borderRadius: 3,
            padding: "4px 8px",
            boxSizing: "border-box",
          }}
        >
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 240 40"
            preserveAspectRatio="none"
            role="img"
            aria-label={`College ID barcode ${user.studentId || ""}`}
          >
            {(() => {
              const safe = String(user.studentId || user._id || "ACC");
              const widths = encodeCode128B(safe);
              const totalUnits = widths.reduce((a, b) => a + b, 0);
              const unit = 240 / totalUnits;
              let x = 0;
              const rects = [];
              widths.forEach((w, i) => {
                const barW = w * unit;
                if (i % 2 === 0) {
                  rects.push(<rect key={i} x={x} y={0} width={barW} height={40} fill={C.slate} />);
                }
                x += barW;
              });
              return rects;
            })()}
          </svg>
        </div>
      )}

      <div style={{ position: "absolute", left: 28, right: 28, top: 172 }}>
        {fields.terms && (
          <div style={{ color: C.slate, fontSize: 10, lineHeight: "15px" }}>
            <p style={{ fontWeight: 800, color: C.rust, fontSize: 11, marginBottom: 4 }}>
              {texts.termsTitle || "Terms & Conditions"}
            </p>
            <p style={{ marginBottom: 3 }}>{texts.termsText1}</p>
            <p style={{ marginBottom: 3 }}>{texts.termsText2}</p>
            <p>{texts.termsText3}</p>
          </div>
        )}

        {fields.contact && (
          <div style={{ marginTop: 12, color: C.slate, fontSize: 9.5, lineHeight: "14px" }}>
            {fields.contactAddress && <ContactLine label="Address" value={texts.address} />}
            {fields.contactEmail && <ContactLine label="Email" value={texts.email} />}
            {fields.contactWebsite && <ContactLine label="Web" value={texts.website} />}
          </div>
        )}
      </div>

      {fields.signature && (
        <div style={{ position: "absolute", left: 28, bottom: 60, textAlign: "center" }}>
          <div style={{ width: 96, borderBottom: `1.5px solid ${C.slate}`, height: 22 }} />
          <div style={{ color: C.slate, fontSize: 8.5, marginTop: 3, fontWeight: 600 }}>
            {texts.signatureLabel || "Authorized Signature"}
          </div>
        </div>
      )}

      <div style={{ position: "absolute", bottom: 26, right: 22 }}>
        <DotGrid rows={3} cols={4} size={4} gap={8} color={C.rust} />
      </div>
    </CardShell>
  );
}

function ContactLine({ label, value }) {
  if (!value) return null;
  return (
    <div style={{ display: "-webkit-box", WebkitLineClamp: 2,
      WebkitBoxOrient: "vertical", overflow: "hidden", wordBreak: "break-word" }}>
      <span style={{ fontWeight: 800, color: C.rust }}>{label}: </span>
      {value}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main                                                               */
/* ------------------------------------------------------------------ */
export default function IdCardClient() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [queue, setQueue] = useState([]);
  const [selectedSizeId, setSelectedSizeId] = useState(CARD_SIZES[0].id);

  const selectedSize = useMemo(
    () => CARD_SIZES.find((s) => s.id === selectedSizeId) || CARD_SIZES[0],
    [selectedSizeId]
  );

  const [fields, setFields] = useState({
    logo: true, heading: true, subHeading: true, photo: true, name: true,
    designation: true, studentId: true, membershipId: true, department: true,
    classOrYear: false, session: false, collegeName: false, bloodGroup: false,
    customNote: false, terms: true, contact: true, contactAddress: true,
    contactEmail: true, contactPhone: false, contactWebsite: true,
    signature: true, barcode: true,
    barcodeBack: true, // NEW: college ID barcode on back
  });

  const [texts, setTexts] = useState({
    heading: "ACC CAREER CLUB",
    subHeading: "Adamjee Cantonment College",
    customNote: "Empowering Careers, Building Futures",
    termsTitle: "Terms & Conditions",
    termsText1: "This card is the property of ACC Career Club.",
    termsText2: "Non-transferable. Use is subject to club rules.",
    termsText3: "If found, please return to the club office.",
    address: "Adamjee Cantonment College, Dhaka Cantonment",
    email: "acc.careerclub@gmail.com",
    phone: "+880 1XXX-XXXXXX",
    website: "www.acccareerclub.com",
    signatureLabel: "Authorized Signature",
  });

  useEffect(() => {
    const q = search.trim();
    if (!q) { setResults([]); return; }
    const t = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/id-card/users?search=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (data.success) setResults(data.users || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const toggleField = (key) => setFields((f) => ({ ...f, [key]: !f[key] }));
  const setText = (key) => (e) => setTexts((t) => ({ ...t, [key]: e.target.value }));

  const addToQueue = (user) => {
    setQueue((q) => (q.some((u) => u._id === user._id) ? q : [...q, user]));
  };
  const removeFromQueue = (id) => setQueue((q) => q.filter((u) => u._id !== id));
  const clearQueue = () => setQueue([]);

  const handlePrint = () => window.print();

  return (
    <div className="min-h-screen py-8 px-2 sm:px-6 lg:px-8"
      style={{ background: `linear-gradient(135deg, ${C.cream} 0%, #f1ede3 60%, ${C.gold}33 100%)` }}>
      <div className="max-w-7xl mx-auto">
        <DashboardMenu />

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-8 mb-6 gap-3 no-print">
          <div>
            <Link href="/dashboard/settings" className="flex items-center mb-2 sm:mb-0"
              style={{ color: C.slate }}>
              <FaArrowLeft className="mr-2" /> Back
            </Link>
            <h1 className="text-3xl mt-2 sm:text-4xl font-bold flex items-center gap-3"
              style={{ color: C.slate }}>
              <IoIdCardOutline style={{ color: C.rust }} /> ID Cards Generation
            </h1>
          </div>
          <button onClick={handlePrint} disabled={!queue.length}
            className="flex items-center gap-2 text-white font-semibold px-5 py-2.5 rounded-lg shadow transition disabled:opacity-40"
            style={{ background: C.rust }}>
            <FaPrint /> Print {queue.length || ""} Card{queue.length === 1 ? "" : "s"}
          </button>
        </div>

        {queue.length > 0 && (
          <div className="no-print mb-4 text-xs rounded-lg px-3 py-2"
            style={{ color: C.slate, background: `${C.gold}33`, border: `1px solid ${C.gold}88` }}>
            Tip: In the print dialog, enable <b>Background graphics</b> and set margins to <b>None</b>.
            Cards are laid out on an A4 page automatically with tight spacing.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT */}
          <div className="no-print lg:col-span-5 space-y-5">
            <div className="rounded-2xl shadow p-4 border" style={{ background: "#fff", borderColor: C.gold }}>
              <div className="flex items-center gap-2 mb-3">
                <FaSearch style={{ color: C.rust }} />
                <input value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, ID, email, college…"
                  className="flex-1 bg-transparent outline-none text-sm" style={{ color: C.slate }} />
                {loading && <FaSpinner className="animate-spin" style={{ color: C.rust }} />}
              </div>

              {search.trim() && (
                <div className="max-h-56 overflow-y-auto divide-y divide-gray-100">
                  {!loading && results.length === 0 && (
                    <div className="text-sm text-gray-500 py-3">No matches.</div>
                  )}
                  {results.map((u) => {
                    const inQueue = queue.some((q) => q._id === u._id);
                    return (
                      <div key={u._id} className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-gray-50">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                          style={{ background: `${C.gold}55`, color: C.slate }}>
                          {(u.fullName || "?").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold truncate" style={{ color: C.slate }}>
                            {u.fullName}
                          </div>
                          <div className="text-[11px] text-gray-500 truncate">
                            {u.studentId} · {u.department}
                          </div>
                        </div>
                        <button onClick={() => addToQueue(u)} disabled={inQueue}
                          className="text-xs px-2 py-1 rounded font-semibold disabled:opacity-40 flex items-center gap-1"
                          style={{ background: inQueue ? "#ddd" : C.rust, color: inQueue ? "#666" : "#fff" }}>
                          {inQueue ? "Added" : (<><FaPlus className="text-[10px]" /> Add</>)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Size selector */}
            <div className="rounded-2xl shadow p-4 border" style={{ background: "#fff", borderColor: C.gold }}>
              <h2 className="font-bold mb-2" style={{ color: C.slate }}>Card Size</h2>
              <div className="flex flex-wrap gap-2">
                {CARD_SIZES.map((s) => (
                  <button key={s.id} onClick={() => setSelectedSizeId(s.id)}
                    className="text-xs px-3 py-1.5 rounded font-semibold transition"
                    style={{
                      background: selectedSizeId === s.id ? C.rust : "#f0f0f0",
                      color: selectedSizeId === s.id ? "#fff" : C.slate,
                      border: `1px solid ${selectedSizeId === s.id ? C.rust : "#ddd"}`,
                    }}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl shadow p-4 border" style={{ background: "#fff", borderColor: C.gold }}>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-bold" style={{ color: C.slate }}>Print Queue ({queue.length})</h2>
                {queue.length > 0 && (
                  <button onClick={clearQueue}
                    className="text-xs px-2 py-1 rounded flex items-center gap-1"
                    style={{ background: "#f0f0f0", color: C.slate }}>
                    <FaTrash className="text-[10px]" /> Clear
                  </button>
                )}
              </div>
              {queue.length === 0 ? (
                <div className="text-xs text-gray-500 py-3">
                  Search above and click <b>Add</b> to queue users.
                </div>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-gray-100">
                  {queue.map((u) => (
                    <div key={u._id} className="flex items-center gap-3 py-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
                        style={{ background: `${C.gold}55`, color: C.slate }}>
                        {(u.fullName || "?").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold truncate" style={{ color: C.slate }}>
                          {u.fullName}
                        </div>
                        <div className="text-[11px] text-gray-500 truncate">
                          {u.studentId} · {u.department}
                        </div>
                      </div>
                      <button onClick={() => removeFromQueue(u._id)}
                        className="text-xs px-2 py-1 rounded"
                        style={{ background: "#fdecea", color: C.rust }}>
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl shadow p-4 border" style={{ background: "#fff", borderColor: C.gold }}>
              <h2 className="font-bold mb-2" style={{ color: C.slate }}>Front — Fields</h2>
              <div className="grid grid-cols-2 gap-x-4">
                <ToggleRow label="Logo" checked={fields.logo} onChange={() => toggleField("logo")} />
                <ToggleRow label="Club Heading" checked={fields.heading} onChange={() => toggleField("heading")} />
                <ToggleRow label="Sub Heading" checked={fields.subHeading} onChange={() => toggleField("subHeading")} />
                <ToggleRow label="Photo" checked={fields.photo} onChange={() => toggleField("photo")} />
                <ToggleRow label="Name" checked={fields.name} onChange={() => toggleField("name")} />
                <ToggleRow label="Designation" checked={fields.designation} onChange={() => toggleField("designation")} />
                <ToggleRow label="Student ID" checked={fields.studentId} onChange={() => toggleField("studentId")} />
                <ToggleRow label="Membership ID" checked={fields.membershipId} onChange={() => toggleField("membershipId")} />
                <ToggleRow label="Department" checked={fields.department} onChange={() => toggleField("department")} />
                <ToggleRow label="Class / Year" checked={fields.classOrYear} onChange={() => toggleField("classOrYear")} />
                <ToggleRow label="Session" checked={fields.session} onChange={() => toggleField("session")} />
                <ToggleRow label="College Name" checked={fields.collegeName} onChange={() => toggleField("collegeName")} />
                <ToggleRow label="Blood Group" checked={fields.bloodGroup} onChange={() => toggleField("bloodGroup")} />
                <ToggleRow label="Custom Tagline" checked={fields.customNote} onChange={() => toggleField("customNote")} />
                <ToggleRow label="Barcode (front)" checked={fields.barcode} onChange={() => toggleField("barcode")} />
              </div>

              <h2 className="font-bold mt-4 mb-2" style={{ color: C.slate }}>Back — Fields</h2>
              <div className="grid grid-cols-2 gap-x-4">
                <ToggleRow label="Barcode (College ID)" checked={fields.barcodeBack} onChange={() => toggleField("barcodeBack")} />
                <ToggleRow label="Terms & Conditions" checked={fields.terms} onChange={() => toggleField("terms")} />
                <ToggleRow label="Contact Block" checked={fields.contact} onChange={() => toggleField("contact")} />
                <ToggleRow label="Address" checked={fields.contactAddress} onChange={() => toggleField("contactAddress")} />
                <ToggleRow label="Email" checked={fields.contactEmail} onChange={() => toggleField("contactEmail")} />
                <ToggleRow label="Website" checked={fields.contactWebsite} onChange={() => toggleField("contactWebsite")} />
                <ToggleRow label="Signature" checked={fields.signature} onChange={() => toggleField("signature")} />
              </div>
            </div>

            <div className="rounded-2xl shadow p-4 border space-y-3" style={{ background: "#fff", borderColor: C.gold }}>
              <h2 className="font-bold" style={{ color: C.slate }}>Editable Text</h2>
              <TextInput label="Club Heading" value={texts.heading} onChange={setText("heading")} />
              <TextInput label="Sub Heading" value={texts.subHeading} onChange={setText("subHeading")} />
              <TextInput label="Custom Tagline" value={texts.customNote} onChange={setText("customNote")} />
              <TextInput label="Terms Title" value={texts.termsTitle} onChange={setText("termsTitle")} />
              <TextInput label="Terms Line 1" value={texts.termsText1} onChange={setText("termsText1")} />
              <TextInput label="Terms Line 2" value={texts.termsText2} onChange={setText("termsText2")} />
              <TextInput label="Terms Line 3" value={texts.termsText3} onChange={setText("termsText3")} />
              <TextInput label="Address" value={texts.address} onChange={setText("address")} />
              <TextInput label="Email" value={texts.email} onChange={setText("email")} />
              <TextInput label="Website" value={texts.website} onChange={setText("website")} />
              <TextInput label="Signature Label" value={texts.signatureLabel} onChange={setText("signatureLabel")} />
            </div>
          </div>

          {/* RIGHT */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl shadow p-5 border" style={{ background: "#ffffffcc", borderColor: C.gold }}>
              <div className="flex items-center justify-between mb-4 no-print">
                <h2 className="font-bold" style={{ color: C.slate }}>Live Preview</h2>
                <span className="text-xs text-gray-500">
                  {queue.length
                    ? `${queue.length} card${queue.length > 1 ? "s" : ""} queued · ${selectedSize.label}`
                    : "Add users from the search panel"}
                </span>
              </div>

              {queue.length === 0 ? (
                <div className="text-sm text-gray-500 py-16 text-center">
                  Search for a user and click <b>Add</b> to preview their ID card.
                </div>
              ) : (
                <div id="id-card-print-area" className="flex flex-wrap justify-center gap-6">
                  {queue.map((user) => (
                    <div key={user._id} className="id-card-pair relative">
                      <button onClick={() => removeFromQueue(user._id)}
                        className="no-print absolute -top-3 -right-3 z-10 w-7 h-7 rounded-full flex items-center justify-center shadow"
                        style={{ background: C.rust, color: "#fff" }}
                        title="Remove this card">
                        <FaTimes className="text-xs" />
                      </button>

                      <div className="flex flex-wrap justify-center gap-6">
                        <CardFront user={user} fields={fields} texts={texts} size={selectedSize} />
                        <CardBack user={user} fields={fields} texts={texts} size={selectedSize} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PRINT STYLES — tighter packing on A4 */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 5mm;
          }
          html, body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          body * { visibility: hidden !important; }
          #id-card-print-area,
          #id-card-print-area * { visibility: visible !important; }
          .no-print { display: none !important; }

          #id-card-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            display: flex;
            flex-wrap: wrap;
            align-content: flex-start;
            justify-content: flex-start;
            gap: 1.5mm;
            padding: 0;
            background: #ffffff !important;
          }

          .id-card-pair {
            display: inline-flex;
            gap: 1.5mm;
            page-break-inside: avoid;
            break-inside: avoid;
            margin: 0;
          }

          .id-card-face {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-shadow: none !important;
            margin: 0;
            page-break-inside: avoid;
            break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}

function TextInput({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="text-[11px] uppercase tracking-wide" style={{ color: C.rust }}>
        {label}
      </span>
      <input value={value} onChange={onChange}
        className="mt-0.5 w-full rounded-lg px-3 py-1.5 text-sm outline-none"
        style={{ background: "#fff", border: `1px solid ${C.gold}88`, color: C.slate }} />
    </label>
  );
}