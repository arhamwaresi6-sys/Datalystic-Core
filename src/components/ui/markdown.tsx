import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Renders member-authored Markdown safely (raw HTML is not rendered). */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="reading">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{children}</ReactMarkdown>
    </div>
  )
}
