export const RESUME_URL = "/Dhruv_Grover_Resume.pdf";
export const EMAIL = "dhruvgrover1024@gmail.com";
export const GITHUB_URL = "https://github.com/dhruvgrover1251";
export const LINKEDIN_URL = "https://linkedin.com/in/dhruv-grover-8329481a1/";

// Order matches the order sections appear on the page.
export const NAV_SECTIONS = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

// ---- SEO / GEO: one source of truth for who the site is about ----
export const SITE_URL = "https://dhruvgrover1251.github.io";
export const SITE_NAME = "Dhruv Grover";
export const SITE_DESCRIPTION =
  "Dhruv Grover is a Machine Learning Engineer at Prodigal (IIT Roorkee) who builds production AI systems: LLM fine-tuning and serving, voice-agent evaluation, agentic platforms and real-time NLP pipelines. He writes interactive explainers on transformers and LLM inference.";

// Short version for <meta name="description"> (Google shows ~160 characters).
export const SITE_META_DESCRIPTION =
  "Dhruv Grover, ML Engineer at Prodigal (IIT Roorkee): LLM fine-tuning, voice-agent evaluation, agentic platforms, and interactive explainers on LLM inference.";

export const AUTHOR = {
  name: "Dhruv Grover",
  jobTitle: "Machine Learning Engineer",
  worksFor: "Prodigal",
  alumniOf: "Indian Institute of Technology Roorkee",
  url: SITE_URL,
  sameAs: [GITHUB_URL, LINKEDIN_URL],
  knowsAbout: [
    "Large language models", "LLM fine-tuning", "LoRA", "LLM inference", "KV cache", "vLLM", "SGLang",
    "Voice agent evaluation", "Retrieval-augmented generation", "Transformers", "NLP", "PySpark", "Kubernetes",
  ],
};
