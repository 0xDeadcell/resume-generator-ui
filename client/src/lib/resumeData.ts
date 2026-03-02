// ── Types ─────────────────────────────────────────────────────────────────

export interface ContactField {
  /** Display label shown before the value (e.g. "LinkedIn"). Empty string = no label. */
  label: string;
  /** The visible text value (e.g. "Matthew Wise", "(916) 792-2861") */
  value: string;
  /** Optional URL. If set, the value renders as a hyperlink in the DOCX. */
  url: string;
}

export interface Contact {
  name: string;
  /** Structured contact fields shown on the contact line (location, phone, email, links…) */
  fields: ContactField[];
  // Legacy flat fields kept for backward compat — prefer `fields`
  location?: string;
  phone?: string;
  email?: string;
  linkedin?: string;
  linkedin_url?: string;
}

export interface Section {
  id: string;
  title: string;
  raw_content: string;
  /** If true, the section title is hidden from the DOCX output */
  hide_title?: boolean;
}

export interface ResumeData {
  contact: Contact;
  sections: Section[];
}

// ── Spacing overrides (per-section or global) ─────────────────────────────

export interface SpacingOverride {
  /** "exact" | "atLeast" | "auto" */
  line_rule?: "exact" | "atLeast" | "auto";
  /** Line spacing value in cm */
  line_cm?: number;
  /** Paragraph spacing before in cm */
  space_before_cm?: number;
  /** Paragraph spacing after in cm */
  space_after_cm?: number;
  /** Left indent in cm */
  indent_left_cm?: number;
  /** Right indent in cm */
  indent_right_cm?: number;
  /** Hanging indent in cm (bullets/subsections) */
  indent_hanging_cm?: number;
}

export interface SectionOverride {
  font_name?: string;
  font_size?: number;
  heading_font_name?: string;
  heading_font_size?: number;
  heading_fill?: string;
  /** Spacing for section heading paragraph */
  heading_spacing?: SpacingOverride;
  /** Spacing for body paragraphs in this section */
  body_spacing?: SpacingOverride;
  /** Spacing for bullet paragraphs in this section */
  bullet_spacing?: SpacingOverride;
}

export interface FormattingOverrides {
  margin_top?: number;
  margin_bottom?: number;
  margin_left?: number;
  margin_right?: number;
  border_sz?: number;
  border_space?: number;
  name_font_name?: string;
  name_font_size?: number;
  /** Name line spacing rule: "exact" | "atLeast" | "auto" */
  name_line_rule?: "exact" | "atLeast" | "auto";
  /** Name line spacing in cm */
  name_line_cm?: number;
  /** Name paragraph spacing before in cm */
  name_space_before_cm?: number;
  /** Name paragraph spacing after in cm */
  name_space_after_cm?: number;
  contact_font_size?: number;
  /** Contact line spacing rule */
  contact_line_rule?: "exact" | "atLeast" | "auto";
  /** Contact line spacing in cm */
  contact_line_cm?: number;
  /** Contact paragraph spacing before in cm */
  contact_space_before_cm?: number;
  /** Contact paragraph spacing after in cm */
  contact_space_after_cm?: number;
  heading_font_name?: string;
  heading_font_size?: number;
  heading_fill?: string;
  /** Page size preset: 'us_letter' | 'a4' | 'legal' | 'a5' | 'b5' | 'custom' */
  page_size?: string;
  /** Custom page width in inches (only used when page_size='custom') */
  page_width_in?: number;
  /** Custom page height in inches (only used when page_size='custom') */
  page_height_in?: number;
  section_overrides?: Record<string, SectionOverride>;
  /** Body text font size override in pt (used by fit-to-page font fallback) */
  body_font_size?: number;
}

// ── Section version saving ─────────────────────────────────────────────────

export interface SectionVersion {
  id: string;
  section_id: string;
  label: string;
  raw_content: string;
  saved_at: string; // ISO timestamp
  template_id: string; // template it was saved under
  template_label: string;
}

// ── Default resume content (Matthew Wise) ─────────────────────────────────

export const DEFAULT_CONTACT: Contact = {
  name: "Matthew Wise",
  fields: [
    { label: "", value: "Austin, TX", url: "" },
    { label: "", value: "(916) 792-2861", url: "" },
    { label: "", value: "matt2wise+resume@gmail.com", url: "mailto:matt2wise+resume@gmail.com" },
    { label: "LinkedIn", value: "Matthew Wise", url: "https://www.linkedin.com/in/matthew-wise-cyber/" },
  ],
};

export const DEFAULT_SECTIONS: Section[] = [
  {
    id: "profile",
    title: "Profile",
    raw_content: `Experienced US Veteran with specialized experience in threat detection, incident response, and APT analysis. Impressive track record of leading international investigations, reverse engineering, and development of innovative security solutions to protect digital assets. Expert in conducting threat hunts across NATO systems, with a focus on sophisticated malware detection. Adept at creating automated tools that significantly enhanced operational effectiveness in identifying and mitigating advanced cyber threats. Proficient in mitigating numerous intrusions across allied networks and creating comprehensive courses and ranges for next-generation intelligence officers. Committed to leveraging cutting-edge skills in Python, advanced forensics, and cloud security to fortify organizations against tomorrow's cyber challenges.`,
  },
  {
    id: "technical_skills",
    title: "Technical Skills",
    raw_content: `- **Languages & Development Skills:** Python, PowerShell, C++, HTML, CSS, JS, VQL, SQL, DevSecOps, Git, Terraform, Ansible, Bash, Batch, Powershell
- **Systems/Cloud Tools:** MacOS, Windows, Linux, Azure, GCP, AWS Cloudtrail, Lambda, IAM, S3, ECS, EC2
- **Protocols:** TCP/IP, SSL/TLS, HTTP, DNS, SMB/DCERPC, Kerberos
- **Tools:** Elastic/Kibana/Splunk, Velociraptor, Arkime, Yara, Sigma, IDA Pro/Ghidra, OpenCTI, MISP, Wireshark, Endgame, Crowdstrike, SentinelOne, Flare, REMnux, Sysinternals Suite, SIEM, SOAR, EDR, XDR, IDS/IPS, WAF, Security Onion,, Web Proxies, VPNs, VSCode, Timeline Explorer, Volatility
- **System Administration:** VSphere/VMWare ESXi, Terraform/Ansible, Docker, Sysinternals, Remnux, CI/CD Pipelines, Git Runners/Pipelines
- **Security Specialties:** SIEM Engineering, Digital Forensics, Cloud Forensics, MITRE Threat Hunting, Enterprise IR, Cloud Security, Automation Engineering, Detection Engineering, Signature Writing, Exploit Development, Reverse Engineering, Networking, Vulnerability Analysis, Consulting`,
  },
  {
    id: "work_history",
    title: "Work History",
    raw_content: `### Lead Engineer | Team Lead, Booz Allen Hamilton – Remote, San Antonio, TX | Sep 2024 – Present

- Engineered and delivered enterprise cyber ranges (100 - 200+ endpoints) for hundreds of trainees; translated customer requirements into repeatable, high-fidelity environments; trained and led engineers through delivery and sustainment.
- Built large SIEM/NSM telemetry environments with realistic user activity, prepped logging for threat hunting, DFIR and analytics.
- Automated range deployment and adversary emulation with Terraform/Ansible; delivered custom repeatable TTP attack chains

### Forensics Escalation Engineer, Varonis Systems – Remote, San Antonio, TX | Dec 2023 – Sep 2024

- Developed advanced forensic systems, including a customizable artifact collection system for diverse operating systems and SIEM integration pipeline supporting online/offline methodologies.
- Led enterprise incident response engagements for many Fortune 500 enterprise clients, municipalities and nations, conducting forensic investigations and creating automated pipelines for secure artifact transfer, significantly improving efficiency.
- Spearheaded a Managed Data Detection & Response (MDDR) service, valued at over $100M serving as a lead architect and incident commander for multiple mission-critical security initiatives.

### Senior Cyber Threat Hunter, USCYBERCOM/USAF – San Antonio, TX | Jun 2020 – Nov 2023

- Led international threat-hunting operations with **10+ member team**, mitigating **33 intrusions** across allied networks.
- Analyzed **20+ forensic images** and **16 malicious files**, exposing APT implants and a campaign targeting **44 international sites**.
- Deployed **14,000 endpoint agents** across **375 global locations**, securing **2 mission-critical networks** and developed custom tools, including real-time packet modification application and open-source "Jotunheimr" App Dashboard.
- Engineered an automated system for hunt tickets based on **MITRE Techniques** and coordinated with **3rd-party vendors** and international Intelligence Community partners to implement comprehensive **threat management strategies**.
- Conducted threat hunting across NATO systems, analyzing **10M** host/network logs and **193M** logs from **1000+** endpoints.
- Uncovered **9 adversary implants**, including **7** previously undiscovered ones, in **3 days** - **5 months** faster than national average.
- Established enterprise-level Cyber Lab with automated setup tools, deploying **39-device SIEM** domain in under **40 minutes**.

### Senior Threat Intelligence Analyst | Datalink Analyst, CONFIDENTIAL | Sep 2016 – May 2020

- Developed a first of it's kind **Python-based report automation tool**, increasing efficiency by **90%** for **45 personnel** for critical reports.
- Delivered **high-impact threat intelligence** and developed a **comprehensive training curriculum** for over **100 next-generation intelligence officers**, enhancing their analytical capabilities and operational readiness.
- Received award from **Director of the National Security Agency (DIRNSA)** for exceptional contributions to threat intelligence and data link analysis, with national-level impact.`,
  },
  {
    id: "education",
    title: "Education",
    raw_content: `**Associate of Applied Science in Intelligence Studies** | Community College of the Air Force – Montgomery, AL`,
  },
  {
    id: "professional_development",
    title: "Professional Development",
    raw_content: `- GCED (Analyst ID: 204426, Analyst Number: 5035)
- GCIH (Analyst ID: 204426, Analyst Number: 44256)
- GCFA (Analyst ID: 204426, Analyst Number: 19387)
- CISSP (ISC)² - 1634931 / DoD IAT Level III
- Security+ ce, CompTIA - COMP001021503099
- Top Secret/SCI Clearance with CI Poly`,
  },
];

export const SECTION_DISPLAY_NAMES: Record<string, string> = {
  profile: "Profile",
  technical_skills: "Technical Skills",
  work_history: "Work History",
  education: "Education",
  professional_development: "Professional Development",
};

export interface TemplateDetail {
  id: string;
  label: string;
  description: string;
  details: string[];
  defaults: FormattingOverrides;
}

export const TEMPLATES: TemplateDetail[] = [
  {
    id: "classic",
    label: "Classic",
    description: "Exact recreation of the original Matthew Wise resume",
    details: [
      "Font: Calibri throughout",
      "Name: 22pt bold, ALL CAPS, centered, line spacing 0.4cm Exactly",
      "Contact: 10pt, centered, line spacing 0.65cm At Least, top border",
      "Section headings: 11pt, gray fill (#e7e6e6), 3pt before/after",
      "Body text: 9.5pt, justified, single line spacing",
      "Bullets: square (▪), 0.25in left indent, 0.18in hanging",
      "Margins: 0.5in all sides",
      "Page border: thin black box (sz=24)",
      "Job title: bold left, date right-aligned via tab stop",
      "Page 2+ header: name left, page number right",
      "Prof. Dev.: two-column layout",
    ],
    defaults: {
      margin_top: 0.5625,
      margin_bottom: 0.5,
      margin_left: 0.5,
      margin_right: 0.5,
      border_sz: 24,
      border_space: 24,
      name_font_name: "Calibri",
      name_font_size: 22,
      name_line_rule: "exact",
      name_line_cm: 0.4,
      name_space_before_cm: 0,
      name_space_after_cm: 0,
      contact_font_size: 10,
      contact_line_rule: "atLeast",
      contact_line_cm: 0.65,
      contact_space_before_cm: 0,
      contact_space_after_cm: 0,
      heading_font_name: "Calibri",
      heading_font_size: 11,
      heading_fill: "e7e6e6",
      section_overrides: {},
    },
  },
];

// ── Default formatting (matches Classic template) ──────────────────────────

export const DEFAULT_FORMATTING: FormattingOverrides = { ...TEMPLATES[0].defaults, section_overrides: {} };
