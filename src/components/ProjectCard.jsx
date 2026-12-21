import { useState } from "react";
import { Link } from "react-router-dom";
import { SiGithub } from "react-icons/si";
import { FiExternalLink } from "react-icons/fi";
import { useLanguage } from "../context/LanguageContext";
import TechChip from "./TechChip";
import Lightbox from "./Lightbox";
import { trackEvent } from "../utils/analytics";

import ScrollParallaxImage from "./ScrollParallaxImage";
import RippleButton from "./RippleButton";

const ProjectCard = ({ project, highlightCaseStudy = false, scrollParallax = true, onTechClick, filterSkill }) => {
  const { lang, t } = useLanguage();
  const [lightbox, setLightbox] = useState(null);

  const description =
    lang === "en" ? project.description_en : project.description_es;

  return (
    <>
      <div className="rounded-2xl border border-slate-200/60 bg-white/75 dark:border-white/[0.06] dark:bg-white/[0.05] surface-card backdrop-blur-md overflow-hidden transition-all duration-300">
        <div className="grid grid-cols-2 gap-0.5 bg-slate-200/50 dark:bg-white/5">
          {project.screenshots.map((src, i) => (
            <button
              key={src}
              onClick={() => {
                setLightbox(i);
                trackEvent("project_screenshot", {
                  project: project.name,
                  index: i,
                });
              }}
              className="relative overflow-hidden bg-slate-100 dark:bg-white/5 hover:opacity-90 transition-opacity group"
              style={{ aspectRatio: "16/9" }}
            >
              {project.screenshots.length === 2 ? (
                <img
                  src={src}
                  alt={`${project.name} screenshot ${i + 1}`}
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                />
              ) : (
                <ScrollParallaxImage
                  src={src}
                  alt={`${project.name} screenshot ${i + 1}`}
                  active={scrollParallax}
                />
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center z-10">
                <span className="opacity-0 group-hover:opacity-100 text-white text-xs font-medium transition-opacity">
                  {t("projects.view")}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-slate-800 dark:text-white/90 font-semibold text-base">
              {project.name}
            </h3>
            {project.date && (
              <span className="text-xs text-slate-400 dark:text-white/30 shrink-0">
                {project.date}
              </span>
            )}
          </div>
          <p className="text-slate-600 dark:text-white/50 text-xs leading-relaxed mb-4">
            {description}
          </p>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {project.stack.map((tech) => (
              <TechChip
                key={tech}
                name={tech}
                onClick={onTechClick}
                isActive={filterSkill === tech}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RippleButton
              as={Link}
              to={`/projects/${project.id}`}
              className={`inline-block rounded-full border px-4 py-1.5 text-xs transition-all duration-500 cursor-pointer ${
                highlightCaseStudy
                  ? "pulse-beam border-blue-500/50 bg-blue-500/10 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300"
                  : "border-slate-200 dark:border-white/20 bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white/80"
              }`}
              onClick={() =>
                trackEvent("case_study_click", { project: project.id })
              }
            >
              {t("projects.case_study")} →
            </RippleButton>
            {project.repo && (
              <a
                href={project.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/15 bg-white/60 dark:bg-white/5 px-3 py-1.5 text-xs text-slate-600 dark:text-white/70 transition hover:border-slate-300 dark:hover:border-white/30 hover:text-slate-900 dark:hover:text-white"
                onClick={() =>
                  trackEvent("project_link_click", { project: project.id, type: "repo" })
                }
              >
                <SiGithub className="text-xs" />
                {t("projects.repo")}
              </a>
            )}
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/15 bg-white/60 dark:bg-white/5 px-3 py-1.5 text-xs text-slate-600 dark:text-white/70 transition hover:border-blue-400/50 hover:text-blue-600 dark:hover:text-blue-300"
                onClick={() =>
                  trackEvent("project_link_click", { project: project.id, type: "demo" })
                }
              >
                {t("projects.live_site")}
                <FiExternalLink className="text-[11px]" />
              </a>
            )}
          </div>
        </div>
      </div>

      <Lightbox
        images={project.screenshots}
        index={lightbox}
        alt={project.name}
        onClose={() => setLightbox(null)}
        onChange={setLightbox}
      />
    </>
  );
};

export default ProjectCard;
