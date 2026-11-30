import { FileText, ListChecks, Lightbulb, MessagesSquare } from "lucide-react";

/**
 * Quick actions fill the composer with a starter prompt. The user finishes or edits it
 * before sending, so nothing is sent automatically.
 */
export const quickActions = [
  {
    id: "summarize",
    title: "Summarize Documents",
    description: "Generate concise summaries from your uploaded documents.",
    icon: FileText,
    prompt: "Summarize the key content of my documents about ",
  },
  {
    id: "key-points",
    title: "Find Key Points",
    description: "Extract the most important facts, figures and decisions.",
    icon: ListChecks,
    prompt: "List the key points, figures and decisions mentioned in my documents regarding ",
  },
  {
    id: "explain",
    title: "Explain Concepts",
    description: "Break down complex information into plain language.",
    icon: Lightbulb,
    prompt: "Explain in simple terms, using my documents as the source: ",
  },
  {
    id: "related",
    title: "Related Queries",
    description: "Discover useful follow-up questions to explore next.",
    icon: MessagesSquare,
    prompt: "Based on my knowledge base, suggest follow-up questions I should explore about ",
  },
];
