import {
  BarChart3,
  Briefcase,
  Camera,
  ChefHat,
  Code2,
  Dumbbell,
  FlaskConical,
  Languages,
  Megaphone,
  Music,
  Palette,
  PenLine,
  Sigma,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

/** Categories are set by admins, so they're matched by the words in their name. */
const RULES: [RegExp, LucideIcon][] = [
  [/program|develop|code|coding|software|web|app|tech|computer|it\b|cyber|cloud|devops/i, Code2],
  [/data|analytic|excel|sql|machine|ai\b|statistic/i, BarChart3],
  [/design|ui|ux|art|draw|illustrat|graphic|figma/i, Palette],
  [/language|english|urdu|arabic|french|german|spanish|chinese|speak/i, Languages],
  [/music|guitar|piano|sing|vocal|audio/i, Music],
  [/market|social media|seo|brand|sales/i, Megaphone],
  [/business|finance|account|manage|career|entrepreneur/i, Briefcase],
  [/math|calculus|algebra|physics/i, Sigma],
  [/science|chemistry|biology|lab/i, FlaskConical],
  [/writ|blog|content|journal|poetry/i, PenLine],
  [/photo|video|film|edit/i, Camera],
  [/health|fitness|sport|yoga|gym/i, Dumbbell],
  [/cook|food|bak/i, ChefHat],
];

/** The picture used for a skill's category on cards: an icon that matches the subject. */
export function categoryIcon(category: string): LucideIcon {
  return RULES.find(([pattern]) => pattern.test(category))?.[1] ?? Sparkles;
}
