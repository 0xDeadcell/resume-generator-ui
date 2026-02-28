// ── Types ─────────────────────────────────────────────────────────────────

export interface Contact {
  name: string;
  location: string;
  phone: string;
  email: string;
  linkedin: string;
}

export interface Section {
  id: string;
  title: string;
  raw_content: string;
}

export interface ResumeData {
  contact: Contact;
  sections: Section[];
}

// ── Default resume content (Matthew Wise) ─────────────────────────────────

export const DEFAULT_CONTACT: Contact = {
  name: "Matthew Wise",
  location: "Austin, TX",
  phone: "(916) 792-2861",
  email: "matt2wise+resume@gmail.com",
  linkedin: "Matthew Wise",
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
    raw_content: `**Lead Engineer | Team Lead, Booz Allen Hamilton – Remote, San Antonio, TX**
*Sep 2024 – Present*

- Engineered and delivered enterprise cyber ranges (100 - 200+ endpoints) for hundreds of trainees; translated customer requirements into repeatable, high-fidelity environments; trained and led engineers through delivery and sustainment.
- Built large SIEM/NSM telemetry environments with realistic user activity, prepped logging for threat hunting, DFIR and analytics.
- Automated range deployment and adversary emulation with Terraform/Ansible; delivered custom repeatable TTP attack chains

**Forensics Escalation Engineer, Varonis Systems – Remote, San Antonio, TX**
*Dec 2023 – Sep 2024*

- Developed advanced forensic systems, including a customizable artifact collection system for diverse operating systems and SIEM integration pipeline supporting online/offline methodologies.
- Led enterprise incident response engagements for many Fortune 500 enterprise clients, municipalities and nations, conducting forensic investigations and creating automated pipelines for secure artifact transfer, significantly improving efficiency.
- Spearheaded a Managed Data Detection & Response (MDDR) service, valued at over $100M serving as a lead architect and incident commander for multiple mission-critical security initiatives.

**Senior Cyber Threat Hunter, USCYBERCOM/USAF – San Antonio, TX**
*Jun 2020 – Nov 2023*

- Led international threat-hunting operations with 10+ member team, mitigating 33 intrusions across allied networks.
- Analyzed 20+ forensic images and 16 malicious files, exposing APT implants and a campaign targeting 44 international sites.
- Deployed 14,000 endpoint agents across 375 global locations, securing 2 mission-critical networks and developed custom tools, including real-time packet modification application and open-source "Jotunheimr" App Dashboard.
- Engineered an automated system for hunt tickets based on MITRE Techniques and coordinated with 3rd-party vendors and international Intelligence Community partners to implement comprehensive threat management strategies.
- Conducted threat hunting across NATO systems, analyzing 10M host/network logs and 193M logs from 1000+ endpoints.
- Uncovered 9 adversary implants, including 7 previously undiscovered ones, in 3 days - 5 months faster than national average.
- Established enterprise-level Cyber Lab with automated setup tools, deploying 39-device SIEM domain in under 40 minutes.

**Senior Threat Intelligence Analyst | Datalink Analyst, CONFIDENTIAL**
*Sep 2016 – May 2020*

- Developed a first of it's kind Python-based report automation tool, increasing efficiency by 90% for 45 personnel for critical reports.
- Delivered high-impact threat intelligence and developed a comprehensive training curriculum for over 100 next-generation intelligence officers, enhancing their analytical capabilities and operational readiness.
- Received award from Director of the National Security Agency (DIRNSA) for exceptional contributions to threat intelligence and data link analysis, with national-level impact.`,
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

export interface SectionOverride {
  font_name?: string;
  font_size?: number;
  heading_font_name?: string;
  heading_font_size?: number;
  heading_fill?: string;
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
  contact_font_size?: number;
  heading_font_name?: string;
  heading_font_size?: number;
  heading_fill?: string;
  section_overrides?: Record<string, SectionOverride>;
}

export const TEMPLATES: TemplateDetail[] = [
  {
    id: "classic",
    label: "Classic",
    description: "Exact recreation of the original resume",
    details: [
      "Font: Calibri throughout",
      "Name: 22pt bold, ALL CAPS, centered",
      "Section headings: 11pt, gray fill (#e7e6e6)",
      "Body text: 9.5pt, justified",
      "Bullets: square (▪), 0.25in indent",
      "Margins: 0.5in all sides",
      "Page border: thin black box",
      "Job title: bold left, date right-aligned",
      "Page 2+ header: name left, page right",
      "Prof. Dev.: two-column layout",
    ],
    defaults: {
      margin_top: 0.5,
      margin_bottom: 0.5,
      margin_left: 0.5,
      margin_right: 0.5,
      border_sz: 24,
      border_space: 24,
      name_font_name: "Calibri",
      name_font_size: 22,
      contact_font_size: 10,
      heading_font_name: "Calibri",
      heading_font_size: 11,
      heading_fill: "e7e6e6",
    },
  },
];
