export { modules, type ModuleId, type PlatformModule as LandingModule } from "@/shared/platform/modules";

/** Figures come from the team's project proposal, which cites P@SHA 2025-26. */
export const gapStats = [
  { value: 18.3, decimals: 1, suffix: "%", bar: 18.3, label: "of IT/CS graduates get hired in a relevant field" },
  { value: 31.2, decimals: 1, suffix: "%", bar: 31.2, label: "graduate unemployment, against 6.5% in general" },
  { value: 65, decimals: 0, suffix: "k+", bar: null, label: "new IT/CS graduates enter the market each year" },
];

/** An illustrative story. It is labelled as an example wherever it is shown. */
export const journey = [
  {
    moduleId: "swap",
    when: "Week 1",
    title: "Trades React for Python",
    body: "Ayesha knows React but needs Python for backend roles. A two-way match finds a peer who wants the opposite, and neither of them pays.",
    proof: "12 swap sessions",
    score: 34,
  },
  {
    moduleId: "mentor",
    when: "Week 4",
    title: "Fills the gaps with a mentor",
    body: "Swaps cover the basics. A verified instructor's course on API design adds the industry habits a peer could not teach.",
    proof: "API design course",
    score: 52,
  },
  {
    moduleId: "projects",
    when: "Week 7",
    title: "Ships with a real team",
    body: "An instructor-led project puts those skills to work on a shared repository, with reviews, deadlines and teammates who depend on the result.",
    proof: "Team project shipped",
    score: 78,
  },
  {
    moduleId: "ai",
    when: "Week 10",
    title: "Prepares with the AI tutor",
    body: "Quizzes and a personal roadmap find the weak spots before an interview. The profile now shows what was learned, built and reviewed.",
    proof: "Interview roadmap done",
    score: 91,
  },
] as const;

export const faqs = [
  {
    question: "What is Skill-Verse?",
    answer:
      "Skill-Verse is one learning platform with four modules: free skill swapping, paid mentoring, instructor-led projects and an AI tutor. One profile connects all of them, so what you do in one place counts everywhere else.",
  },
  {
    question: "Who is it for?",
    answer:
      "It is built first for fresh IT and CS graduates who need practical experience. It also suits working professionals who have to keep their skills current as the industry changes.",
  },
  {
    question: "Is Skill-Verse free?",
    answer:
      "Creating an account and swapping skills with peers is free. Mentoring is paid, because you are learning directly from working professionals, and courses can include free preview lessons before you commit.",
  },
  {
    question: "Do I need to be an expert to swap a skill?",
    answer:
      "No. You only need to know something another learner wants. A two-way match means you both teach what the other wants to learn, and you can start with skills you are still improving.",
  },
  {
    question: "What is the Trust Score?",
    answer:
      "It is one score on your profile that grows with your swaps, reviews, projects and learning. It helps others see that you follow through, and it stays with you across every module.",
  },
  {
    question: "How do paid mentoring and payments work?",
    answer:
      "You pay for the mentoring you choose, and the admin team verifies payments. Instructors request withdrawals, which are approved by an admin rather than paid out automatically.",
  },
  {
    question: "What can the AI tutor actually do?",
    answer:
      "It answers questions about your skill, creates quizzes with instant feedback and builds a roadmap for your goal. It uses your profile to keep its guidance relevant, and it is there whenever you want to practise.",
  },
  {
    question: "Is there a mobile app?",
    answer:
      "Not at the moment. Skill-Verse is a responsive web app, so it works in the browser on your phone, tablet or computer with nothing to install.",
  },
];

/**
 * Footer contact details. The GitHub link is the project's repository. The other
 * values are placeholders until the team has real accounts to point to.
 */
export const contact = {
  email: "contact@skillverse.example",
  location: "Islamabad, Pakistan",
  socials: [
    { id: "github", label: "GitHub", href: "https://github.com/abrarali-se/Skill-Verse" },
    { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/" },
    { id: "youtube", label: "YouTube", href: "https://www.youtube.com/" },
    { id: "x", label: "X", href: "https://x.com/" },
  ],
} as const;
