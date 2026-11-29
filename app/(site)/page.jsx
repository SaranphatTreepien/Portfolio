"use client";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
// components
import Hero from "@/components/Hero";
import Credentials from "@/components/Credentials";
import AboutModal from "@/components/AboutModal";
import LiveProject from "@/components/LiveProject";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import HashScroll from "@/components/site/HashScroll";
import LazySection from "@/components/site/LazySection";

// Activities (with its graph and admin tools), Journey and the CV are the heaviest parts, so their code
// is fetched only when LazySection mounts them
const Work = dynamic(() => import("@/components/Work/Work"), { ssr: false });
const Journey = dynamic(() => import("@/components/Journey"), { ssr: false });
const CV = dynamic(() => import("@/components/CV"), { ssr: false });

// One page, top to bottom: who I am → proof (badges) → work → activities → journey → CV → about → contact.
// Activities, Journey and the CV also keep their own pages.
const Home = () => (
  <MotionConfig reducedMotion="user">
    <HashScroll />
    <Hero />
    <Credentials />
    <LiveProject />
    <LazySection id="Activities" minHeight={1400}>
      <div id="Activities" className="scroll-mt-16 border-t border-gray-900/[0.07] lg:scroll-mt-0">
        <Work />
      </div>
    </LazySection>
    <LazySection id="Journey" minHeight={1600}>
      <Journey />
    </LazySection>
    <LazySection id="cv" minHeight={1200}>
      <CV embedded />
    </LazySection>
    <AboutModal />
    <Contact />
    <Footer />
  </MotionConfig>
);

export default Home;
