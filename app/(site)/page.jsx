"use client";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
// components
import Hero from "@/components/Hero";
import Credentials from "@/components/Credentials";
import AboutModal from "@/components/AboutModal";
import ContactPopup from "@/components/ContactPopup";
import LiveProject from "@/components/LiveProject";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import HashScroll from "@/components/site/HashScroll";
import CvRow from "@/components/home/CvRow";

// Activities (with its graph and admin tools) and Education & skills run in the browser only (ssr: false);
// they mount with the page rather than waiting for a scroll
const Work = dynamic(() => import("@/components/Work/Work"), { ssr: false });
const Journey = dynamic(() => import("@/components/Journey"), { ssr: false });

// One page, top to bottom: who I am and the timeline → proof (badges) → work → activities → education & skills
// → CV (a link to /cv) → about → contact. Activities, Journey (with work) and the CV also keep their own pages.
const Home = () => (
  <MotionConfig reducedMotion="user">
    <HashScroll />
    <Hero />
    <Credentials />
    <LiveProject />
    <div id="Activities" className="scroll-mt-16 border-t border-gray-900/[0.07] lg:scroll-mt-0">
      <Work />
    </div>
    <Journey />
    <CvRow />
    <AboutModal />
    <ContactPopup />
    <Contact />
    <Footer />
  </MotionConfig>
);

export default Home;
