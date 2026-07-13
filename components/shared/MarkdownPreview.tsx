import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

export function MarkdownPreview({
  content,
  className,
  emptyLabel = "Rien à afficher.",
}: {
  content?: string | null;
  className?: string;
  emptyLabel?: string;
}) {
  const value = (content ?? "").trim();
  if (!value) {
    return <p className={cn("text-sm italic text-text-faint", className)}>{emptyLabel}</p>;
  }
  return (
    <div className={cn("prose-gootm", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: (props) => <a {...props} target="_blank" rel="noreferrer noopener" />,
        }}
      >
        {value}
      </ReactMarkdown>
    </div>
  );
}
