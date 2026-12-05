"use client";

import { useState, useEffect, useMemo, useCallback, memo } from "react";
import { useAdmin } from "@/lib/useAdmin";
import { dataChanged, openAdmin, useDataChanged } from "@/lib/adminEvents";
import { motion, AnimatePresence } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createPortal } from "react-dom";
import { FiList, FiShare2, FiStar, FiX } from "react-icons/fi";
import Reveal from "../ui/Reveal";
import WorkItem from "./WorkItem";
import ExperienceGraph from "./ExperienceGraph";
import ExperienceTimeline from "./ExperienceTimeline";
import { useLang } from "../LanguageProvider";
import { COUNTED_TOPICS, TOPIC_STYLE, hasSpecialTopic, isYearCategory, matchesTab } from "./topics";

// --- Icons ---
const TrashIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);
const PencilIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>);
const BackupIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>);
const CheckCircleIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-[#00ff99]"><path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" /></svg>);
const XCircleIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-red-500"><path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm-1.72 6.97a.75.75 0 10-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 101.06 1.06L12 13.06l1.72 1.72a.75.75 0 101.06-1.06L13.06 12l1.72-1.72a.75.75 0 10-1.06-1.06L12 10.94l-1.72-1.72z" clipRule="evenodd" /></svg>);
const SkullIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-red-600"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>);


const buildTopicCounts = (projects) => {
  const counts = { Best: 0, Cloud: 0, Network: 0, DevSecOps: 0, Certificate: 0, Event: 0 };
  for (const item of projects) {
    if (item.isBest === true) counts.Best++;
    for (const topic of COUNTED_TOPICS) {
      if (hasSpecialTopic(item, topic)) counts[topic]++;
    }
  }
  return counts;
};

const WorkCard = memo(function WorkCard({
  item,
  isAdmin,
  isDeleting,
  isDraggingCard,
  isDropBefore,
  isDropAfter,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onEdit,
  onDelete,
}) {
  return (
    <div
      draggable={isAdmin}
      onDragStart={(e) => onDragStart(e, item.slug)}
      onDragOver={(e) => onDragOver(e, item.slug)}
      onDrop={(e) => onDrop(e, item.slug)}
      onDragEnd={onDragEnd}
      className={`relative group rounded-3xl overflow-hidden ${isAdmin ? "cursor-grab active:cursor-grabbing" : ""} ${isDraggingCard ? "opacity-60 scale-[0.98]" : ""} ${isDeleting ? "ring-4 ring-red-500 shadow-2xl shadow-red-500/50" : ""}`}
    >
      {isAdmin && (
        <>
          <div className={`absolute left-4 right-4 top-2 z-20 h-1 rounded-full transition-opacity ${isDropBefore ? "bg-[#00ff99] opacity-100" : "opacity-0"}`} />
          <div className={`absolute left-4 right-4 bottom-2 z-20 h-1 rounded-full transition-opacity ${isDropAfter ? "bg-[#00ff99] opacity-100" : "opacity-0"}`} />
          <div className="absolute top-4 left-4 z-20 pointer-events-none">
            <span className="text-[10px] tracking-[0.25em] font-mono text-white/90 bg-black/60 px-2 py-1 rounded-[3px] border border-white/10">
              DRAG
            </span>
          </div>
        </>
      )}
      <div className="absolute top-14 left-4 z-20 pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity duration-300">
        <span className="text-[10px] tracking-wider font-mono text-white/90 bg-black/70 px-2 py-1 rounded border border-white/10 shadow-sm">
          /{item.slug}
        </span>
      </div>
      {isDeleting && (
        <div className="absolute inset-0 z-50 bg-red-500/30 flex items-center justify-center">
          <div className="bg-white/90 p-3 rounded-full shadow-lg"><TrashIcon className="w-8 h-8 text-red-600 animate-bounce" /></div>
        </div>
      )}
      <WorkItem
        slug={item.slug}
        category={item.category}
        specialTopic={item.specialTopic}
        specialTopics={item.specialTopics}
        img={item.img}
        title={item.title}
        createdAt={item.createdAt}
        link={item.link}
        isCertificate={item.isCertificate}
        isBest={item.isBest}
        isCloud={item.isCloud}
        isNetwork={item.isNetwork}
        isEvent={item.isEvent || item.isCommunity}
        isDevSecOps={item.isDevSecOps}
      />
      {isAdmin && !isDeleting && (
        <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-all z-10 translate-y-2 group-hover:translate-y-0">
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(item); }}
            className="p-2.5 bg-white text-blue-500 rounded-[5px] shadow-lg hover:bg-blue-500 hover:text-white border border-blue-100 hover:scale-110 active:scale-90 transition-transform"
          ><PencilIcon /></button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(item.slug); }}
            className="p-2.5 bg-white text-red-500 rounded-[5px] shadow-lg hover:bg-red-500 hover:text-white border border-red-100 hover:scale-110 active:scale-90 transition-transform"
          ><TrashIcon /></button>
        </div>
      )}
    </div>
  );
});

export default function Work() {
  const { t, lang } = useLang();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [tabValue, setTabValue] = useState("all");
  const [visibleItems, setVisibleItems] = useState(6);

  const { isAdmin } = useAdmin();
  // The admin button is hidden from visitors; open the page with ?admin to see it
  const [showAdminLink, setShowAdminLink] = useState(false);
  useEffect(() => {
    setShowAdminLink(new URLSearchParams(window.location.search).has("admin"));
  }, []);
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
  // Public view: "timeline" (default) or "map" (the graph); admins always get the editable grid
  const [view, setView] = useState("map");
  // Year the visitor is reading on the right; the graph rings it
  const [peekYear, setPeekYear] = useState(null);

  const [isWipingData, setIsWipingData] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [draggedSlug, setDraggedSlug] = useState(null);
  const [dropHint, setDropHint] = useState({ slug: null, position: null });
  const [isReordering, setIsReordering] = useState(false);

  useEffect(() => { fetchProjects(); }, []);
  // The add/edit form lives in AdminHost; it tells this list to load again after a save
  useDataChanged("activities", () => fetchProjects());
  const editActivity = useCallback((item) => openAdmin("activity", item), []);
  useEffect(() => { setVisibleItems(6); }, [tabValue]);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const sortProjectsForDisplay = (list) => {
    return [...list].sort((a, b) => {
      const aDate = new Date(a.createdAt).getTime();
      const bDate = new Date(b.createdAt).getTime();
      const aHasDate = Number.isFinite(aDate);
      const bHasDate = Number.isFinite(bDate);

      if (aHasDate && bHasDate && aDate !== bDate) return bDate - aDate;
      if (aHasDate !== bHasDate) return aHasDate ? -1 : 1;

      const aOrder = Number(a.order);
      const bOrder = Number(b.order);
      const aHasOrder = Number.isFinite(aOrder);
      const bHasOrder = Number.isFinite(bOrder);

      if (aHasOrder && bHasOrder && aOrder !== bOrder) return aOrder - bOrder;
      if (aHasOrder !== bHasOrder) return aHasOrder ? -1 : 1;
      if (a.isBest === true && b.isBest !== true) return -1;
      if (a.isBest !== true && b.isBest === true) return 1;
      return 0;
    });
  };

  const normalizeProjects = (list) => {
    return sortProjectsForDisplay(list).map((item, index) => ({
      ...item,
      order: Number.isFinite(Number(item.order)) ? Number(item.order) : index + 1,
    }));
  };

  const clearDragState = useCallback(() => {
    setDraggedSlug(null);
    setDropHint({ slug: null, position: null });
  }, []);

  const handleDragStart = useCallback((e, slug) => {
    if (!isAdmin) return;
    setDraggedSlug(slug);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", slug);
  }, [isAdmin]);

  const persistProjectOrder = async (orderedProjects) => {
    const updates = orderedProjects.map((item, index) => {
      const nextOrder = index + 1;
      if (Number(item.order) === nextOrder) return null;

      return fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: item.slug,
          originalSlug: item.slug,
          order: nextOrder,
        }),
      });
    }).filter(Boolean);

    if (updates.length > 0) {
      await Promise.all(updates);
    }
  };

  const handleDragOverCard = useCallback((e, slug) => {
    if (!isAdmin || !draggedSlug || draggedSlug === slug) return;
    e.preventDefault();

    const rect = e.currentTarget.getBoundingClientRect();
    const position = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
    setDropHint((prev) => {
      if (prev.slug === slug && prev.position === position) return prev;
      return { slug, position };
    });
    e.dataTransfer.dropEffect = "move";
  }, [isAdmin, draggedSlug]);

  const moveProject = async (dragSlug, targetSlug, position = 'before') => {
    if (!dragSlug || !targetSlug || dragSlug === targetSlug) return;

    const currentProjects = [...projects];
    const fromIndex = currentProjects.findIndex((item) => item.slug === dragSlug);
    const targetIndex = currentProjects.findIndex((item) => item.slug === targetSlug);

    if (fromIndex === -1 || targetIndex === -1) return;

    const nextProjects = [...currentProjects];
    const [movedItem] = nextProjects.splice(fromIndex, 1);

    let insertIndex = targetIndex;
    if (fromIndex < targetIndex) insertIndex -= 1;
    if (position === 'after') insertIndex += 1;

    insertIndex = Math.max(0, Math.min(nextProjects.length, insertIndex));
    nextProjects.splice(insertIndex, 0, movedItem);

    const orderedProjects = nextProjects.map((item, index) => ({
      ...item,
      order: index + 1,
    }));

    setProjects(orderedProjects);
    setIsReordering(true);

    try {
      await persistProjectOrder(orderedProjects);
      showToast('จัดลำดับการ์ดเรียบร้อยแล้ว', 'success');
    } catch (error) {
      console.error(error);
      showToast('บันทึกลำดับไม่สำเร็จ', 'error');
      await fetchProjects();
    } finally {
      setIsReordering(false);
    }
  };

  const handleDropCard = async (e, slug) => {
    e.preventDefault();
    if (!draggedSlug) return;

    const position = dropHint.slug === slug ? dropHint.position || 'before' : 'before';
    await moveProject(draggedSlug, slug, position);
    clearDragState();
  };

  const handleDragEnd = useCallback(() => {
    clearDragState();
  }, [clearDragState]);

  const handleRestore = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!confirm(`⚠️ คุณแน่ใจหรือไม่ที่จะ "กู้คืนข้อมูล" จากไฟล์ ${file.name}? ข้อมูลปัจจุบันจะถูกเขียนทับ`)) { e.target.value = null; return; }
    const reader = new FileReader();
    reader.onload = async (event) => {
      setIsRestoring(true);
      try {
        const data = JSON.parse(event.target.result);
        const res = await fetch('/api/restoreDBMongo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || "Restore failed"); }
        await fetchProjects();
        showToast("กู้คืนข้อมูลสำเร็จ! ฐานข้อมูลถูกอัปเดตแล้ว", "success");
      } catch (error) { showToast(error.message || "เกิดข้อผิดพลาดในการกู้คืนข้อมูล", "error"); }
      finally { setIsRestoring(false); e.target.value = null; }
    };
    reader.readAsText(file);
  };

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) throw new Error(`API Error: ${res.status}`);
      const data = await res.json();
      setProjects(normalizeProjects(Array.isArray(data) ? data : []));
    } catch { setProjects([]); }
    finally { setLoading(false); }
  };

  // --- Tabs data (memoized — คำนวณใหม่เมื่อ projects หรือสถานะปีเปลี่ยน) ---
  const topicCounts = useMemo(() => buildTopicCounts(projects), [projects]);

  // Filter chips: plain labels with a colored dot. A year picked in the map shows up as one more chip.
  const tabData = useMemo(() => {
    const chips = [
      { category: "all", label: t("projects.all"), count: projects.length },
      { category: "Best", label: "Best", count: topicCounts.Best, star: true },
      ...COUNTED_TOPICS.map((topic) => ({
        category: topic,
        label: TOPIC_STYLE[topic].label,
        count: topicCounts[topic],
        color: TOPIC_STYLE[topic].color,
      })),
    ];
    if (isYearCategory(tabValue)) {
      chips.push({ category: tabValue, label: lang === "en" ? String(Number(tabValue) - 543) : tabValue, year: true });
    }
    return chips;
  }, [topicCounts, projects.length, tabValue, lang, t]);

  const filterWork = useMemo(
    () => projects.filter((item) => matchesTab(item, tabValue)),
    [projects, tabValue]
  );

  const visibleWork = useMemo(
    () => filterWork.slice(0, visibleItems),
    [filterWork, visibleItems]
  );

  // Clicking a topic/year hub in the graph filters the cards; clicking the active hub again clears it.
  const handleGraphFilter = (value) => {
    setTabValue(tabValue === value ? "all" : value);
  };

  const handleDeleteProject = async (slug) => {
    if (!confirm("⚠️ คุณแน่ใจหรือไม่ว่าจะลบงานนี้?")) return;
    setDeletingId(slug);
    try {
      const res = await fetch(`/api/projects?slug=${slug}`, { method: 'DELETE' });
      if (res.ok) {
        dataChanged("credentials");
        setTimeout(() => { setProjects((prev) => prev.filter((item) => item.slug !== slug)); setDeletingId(null); showToast("ลบงานเรียบร้อยแล้ว"); }, 600);
      } else throw new Error("Delete failed");
    } catch { showToast("ลบไม่สำเร็จ กรุณาลองใหม่", "error"); setDeletingId(null); }
  };

  const handleWipeDatabase = async () => {
    if (deleteConfirmationText !== "CONFIRM-DELETE") return;
    setIsWipingData(true);
    try {
      const res = await fetch(`/api/resetDBMongo`, { method: 'DELETE' });
      if (res.ok) { setProjects([]); setIsDeleteAllModalOpen(false); setDeleteConfirmationText(""); showToast("ล้างข้อมูลทั้งหมดเรียบร้อยแล้ว", "success"); }
      else { const err = await res.json().catch(() => ({})); throw new Error(err.error || "Wipe failed"); }
    } catch { showToast("เกิดข้อผิดพลาดในการล้างข้อมูล", "error"); }
    finally { setIsWipingData(false); }
  };

  const handleBackup = async () => {
    if (!confirm("ต้องการสำรองข้อมูล (Backup) ทั้งหมดใช่หรือไม่?")) return;
    setIsBackingUp(true);
    try {
      const res = await fetch('/api/backup');
      if (!res.ok) throw new Error("Backup failed");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup_portfolio_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(url);
      showToast("Backup ข้อมูลเรียบร้อยแล้ว!");
    } catch { showToast("เกิดข้อผิดพลาดในการ Backup", "error"); }
    finally { setIsBackingUp(false); }
  };

  if (loading) return (
    <div className="pt-24 flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 border-4 border-[#7edad2]/20 border-t-[#7edad2] rounded-full animate-spin"></div>
      <div className="text-center animate-pulse text-[#7edad2] font-semibold tracking-wide">{t("work.loading")}</div>
    </div>
  );

  return (
    <section className="py-24 lg:py-32" id="work">
      <div className="container mx-auto">

        {/* --- Header, view switch & admin tools --- */}
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <p className="eyebrow">{t("work.eyebrow")}</p>
            <h2 className="section-title mt-3">{t("work.title")}</h2>
            <p className="mt-3 max-w-xl text-[16px] text-gray-500">{t("work.subtitle")}</p>
          </Reveal>
          {!isAdmin ? (
            <div className="inline-flex w-fit rounded-[7px] border border-gray-200 bg-white p-1" role="group" aria-label={t("work.title")}>
              {[["timeline", FiList], ["map", FiShare2]].map(([value, Icon]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setView(value)}
                  aria-pressed={view === value}
                  className={`relative inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3.5 text-[13px] font-medium transition-colors ${view === value ? "text-brand-700" : "text-gray-500 hover:text-primary"}`}
                >
                  {view === value && <motion.span layoutId="work-view" className="absolute inset-0 rounded-[4px] bg-brand-50" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <Icon className="relative h-3.5 w-3.5" />
                  <span className="relative">{t(`work.${value}`)}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-3 items-center justify-center">
              <motion.span initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-xs text-[#00ff99] bg-[#00ff99]/10 px-2 py-1 rounded border border-[#00ff99]/20">
                Admin Mode
              </motion.span>
              <span className="text-xs text-gray-400 self-center">
                {isReordering ? 'กำลังบันทึกลำดับ...' : 'ลากการ์ดเพื่อจัดลำดับได้'}
              </span>
              <motion.button
                initial={{ opacity: 0 }} animate={{ opacity: 0.1 }}
                onClick={() => { setDeleteConfirmationText(""); setIsDeleteAllModalOpen(true); }}
                className="text-[10px] text-gray-400 px-2 py-1 transition-all cursor-pointer font-mono tracking-widest border border-transparent hover:border-red-500/30 hover:opacity-100 hover:text-red-500 rounded"
                title="DANGER ZONE: RESET DATABASE"
              >
                [RESET DB]
              </motion.button>
              <label htmlFor="restore-file-input"
                className={`bg-red-500 text-white px-4 py-2 rounded-[5px] font-bold transition-all text-sm flex items-center gap-2 shadow-sm cursor-pointer hover:scale-105 active:scale-95 ${isRestoring ? 'opacity-50' : 'hover:bg-red-600'}`}
              >
                {isRestoring ? <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span> : <BackupIcon />}
                <span>Restore</span>
                <input type="file" id="restore-file-input" accept=".json" onChange={handleRestore} disabled={isRestoring} className="hidden" />
              </label>
              <button onClick={handleBackup} disabled={isBackingUp}
                className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-[5px] font-bold hover:bg-gray-100 transition-all text-sm flex items-center gap-2 shadow-sm disabled:opacity-50 hover:scale-105 active:scale-95"
              >
                {isBackingUp ? <span className="animate-spin h-4 w-4 border-2 border-gray-500 border-t-transparent rounded-full"></span> : <BackupIcon />}
                <span>Backup</span>
              </button>
              <button onClick={() => openAdmin("activity")}
                className="bg-brand-600 text-white px-4 py-2 rounded-[5px] font-bold hover:bg-brand-700 transition-all text-sm flex items-center gap-2 shadow-sm hover:scale-105 active:scale-95"
              >
                + เพิ่มกิจกรรม
              </button>
            </div>
          )}
        </div>

        {/* --- Filters --- */}
        <Tabs value={tabValue} onValueChange={setTabValue} className="w-full flex flex-col">
          <TabsList className="flex h-auto w-full flex-wrap items-center gap-2 rounded-none border-0 p-0 md:border-0">
            {tabData.map((item) => (
              <TabsTrigger
                key={item.category}
                value={item.category}
                className="h-9 gap-2 rounded-[5px] border border-gray-200 bg-white px-3.5 text-[13.5px] font-medium text-gray-600 hover:border-gray-300 hover:text-primary data-[state=active]:border-brand-600 data-[state=active]:bg-brand-600 data-[state=active]:text-white"
              >
                {item.color && <span className="h-2.5 w-[3px]" style={{ background: item.color }} />}
                {item.star && <FiStar className="h-3.5 w-3.5 text-amber-500" />}
                {item.label}
                {item.count != null && <span className="tabular-nums opacity-50">{item.count}</span>}
                {item.year && <FiX className="h-3.5 w-3.5 opacity-70" aria-label={t("work.clear")} onClick={(e) => { e.preventDefault(); setTabValue("all"); }} />}
              </TabsTrigger>
            ))}
          </TabsList>

          {view === "map" && !isAdmin ? (
            // Wide screens: graph stays put on the left while the years scroll by on the right
            <div className="mt-6 grid gap-10 2xl:mt-8 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] 2xl:gap-8">
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="min-w-0 2xl:sticky 2xl:top-6 2xl:self-start">
                <ExperienceGraph
                  projects={projects}
                  focusTab={tabValue}
                  onSelectFilter={handleGraphFilter}
                  peekYear={peekYear}
                  className="h-[440px] sm:h-[500px] 2xl:h-[calc(100vh-6rem)] 2xl:max-h-[600px]"
                />
              </motion.div>
              <TabsContent value={tabValue} className="mt-0 w-full min-w-0">
                {filterWork.length === 0 ? (
                  <div className="py-10 text-center text-gray-500">{t("work.empty")}</div>
                ) : (
                  <ExperienceTimeline items={filterWork} showAll={tabValue !== "all"} split onActiveYear={setPeekYear} />
                )}
              </TabsContent>
            </div>
          ) : (
          <TabsContent value={tabValue} className="mt-10 w-full">
            {filterWork.length === 0 ? (
              <div className="text-center text-gray-500 py-10">{t("work.empty")}</div>
            ) : !isAdmin ? (
              <ExperienceTimeline items={filterWork} showAll={tabValue !== "all"} />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-[30px]">
                {visibleWork.map((item) => (
                  <WorkCard
                    key={item._id || item.slug}
                    item={item}
                    isAdmin={isAdmin}
                    isDeleting={deletingId === item.slug}
                    isDraggingCard={draggedSlug === item.slug}
                    isDropBefore={dropHint.slug === item.slug && dropHint.position === "before"}
                    isDropAfter={dropHint.slug === item.slug && dropHint.position === "after"}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOverCard}
                    onDrop={handleDropCard}
                    onDragEnd={handleDragEnd}
                    onEdit={editActivity}
                    onDelete={handleDeleteProject}
                  />
                ))}
              </div>
            )}
            {isAdmin && visibleItems < filterWork.length && (
              <div className="flex justify-center mt-12">
                <button
                  onClick={() => setVisibleItems(prev => prev + 6)} 
                  className="btn rounded-[5px] bg-brand-600 text-white hover:bg-brand-700 px-6 hover:scale-105 active:scale-95 transition-transform"
                >
                  {t("work.loadMore", filterWork.length - visibleItems)}
                </button>
              </div>
            )}
          </TabsContent>
          )}
        </Tabs>

        {!isAdmin && showAdminLink && (
          <div className="mt-6 flex justify-end">
            <button onClick={() => openAdmin("login")} className="text-[11px] text-gray-300 transition-colors hover:text-gray-500">
              {t("work.adminAccess")}
            </button>
          </div>
        )}
      </div>

      {/* --- Portals (Toast + Modals) — render เฉพาะเมื่อมี overlay เปิดอยู่ --- */}
      {typeof document !== "undefined" && (toast.show || isDeleteAllModalOpen) && createPortal(
        <>
          {/* Toast - ลด animation เพื่อประหยัด GPU */}
          <AnimatePresence>
            {toast.show && (
              <motion.div
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
                className="fixed bottom-6 right-6 z-[10000] cursor-pointer"
                onClick={() => setToast({ ...toast, show: false })}
              >
                <div className={`flex items-center gap-3 px-6 py-4 rounded-2xl shadow-xl border ${toast.type === "success" ? "bg-black/90 border-[#00ff99]/50" : "bg-black/90 border-red-500/50"}`}>
                  {toast.type === "success" ? <CheckCircleIcon /> : <XCircleIcon />}
                  <div>
                    <h4 className={`font-bold text-sm ${toast.type === "success" ? "text-white" : "text-red-400"}`}>{toast.type === "success" ? "สำเร็จ" : "ข้อผิดพลาด"}</h4>
                    <p className="text-xs text-gray-300">{toast.message}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Delete All Modal - ลด animation */}
          <AnimatePresence>
            {isDeleteAllModalOpen && (
              <div className="fixed inset-0 bg-red-950/85 z-[10000] flex items-center justify-center p-4">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.98 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md border-4 border-red-500 text-center relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-full h-4 bg-[repeating-linear-gradient(45deg,#ef4444,#ef4444_10px,#b91c1c_10px,#b91c1c_20px)]"></div>
                  <div className="flex flex-col items-center gap-4 mt-4">
                    <SkullIcon />
                    <h3 className="text-3xl font-black text-red-600 uppercase tracking-widest">Danger Zone</h3>
                    <p className="text-gray-600 text-sm">คุณกำลังจะ <span className="font-bold text-red-600">ลบข้อมูลทั้งหมด</span> ในฐานข้อมูล<br />การกระทำนี้ <u className="font-bold">ไม่สามารถกู้คืนได้</u></p>
                  </div>
                  <div className="mt-6">
                    <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">พิมพ์ "CONFIRM-DELETE" เพื่อยืนยัน</label>
                    <input type="text"
                      className="border-2 border-red-200 bg-red-50 p-3 rounded-xl w-full text-center font-bold text-red-600 focus:outline-none focus:border-red-500 placeholder:text-red-200"
                      placeholder="CONFIRM-DELETE" value={deleteConfirmationText} onChange={e => setDeleteConfirmationText(e.target.value)} />
                  </div>
                  <div className="flex justify-between gap-3 mt-8">
                    <button onClick={() => setIsDeleteAllModalOpen(false)} className="w-full py-3 rounded-xl font-bold text-gray-500 hover:bg-gray-100 transition-colors">ยกเลิก</button>
                    <button onClick={handleWipeDatabase} disabled={deleteConfirmationText !== "CONFIRM-DELETE" || isWipingData}
                      className="w-full py-3 rounded-xl font-bold bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      {isWipingData ? "กำลังล้างข้อมูล..." : "ลบทั้งหมดเดี๋ยวนี้"}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

        </>,
        document.body
      )}
    </section>
  );
}