import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css'
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx'
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import scss from 'react-syntax-highlighter/dist/esm/languages/prism/scss'
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql'
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx'
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import oneDark from 'react-syntax-highlighter/dist/esm/styles/prism/one-dark'
import { Check, Copy } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { useState } from 'react'

const registeredLanguages = [
  ['markup', markup],
  ['css', css],
  ['scss', scss],
  ['javascript', javascript],
  ['jsx', jsx],
  ['typescript', typescript],
  ['tsx', tsx],
  ['python', python],
  ['sql', sql],
  ['bash', bash],
  ['json', json],
]

registeredLanguages.forEach(([name, language]) => {
  SyntaxHighlighter.registerLanguage(name, language)
})

const supportedLanguages = new Set(
  registeredLanguages.flatMap(([name, language]) => [name, ...(language.aliases ?? [])]),
)

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] text-slate-300 transition hover:bg-white/10 hover:text-white"
      aria-label="Copy code"
    >
      {copied ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function MarkdownCode({ className, children, ...props }) {
  const language = /language-(\w+)/.exec(className || '')?.[1]
  const code = String(children).replace(/\n$/, '')

  if (!language) {
    return <code className={className} {...props}>{children}</code>
  }

  const normalizedLanguage = language.toLowerCase()
  if (!supportedLanguages.has(normalizedLanguage)) {
    return (
      <div className="code-block my-3">
        <div className="code-header">
          <span>{language}</span>
          <CopyButton text={code} />
        </div>
        <pre className="code-body m-0 overflow-auto p-4 text-[0.82rem] leading-6 text-slate-200">
          <code>{code}</code>
        </pre>
      </div>
    )
  }

  return (
    <div className="code-block my-3">
      <div className="code-header">
        <span>{language}</span>
        <CopyButton text={code} />
      </div>
      <div className="code-body">
        <SyntaxHighlighter
          language={normalizedLanguage}
          style={oneDark}
          customStyle={{ margin: 0, padding: '1rem', background: 'transparent', fontSize: '0.82rem' }}
          codeTagProps={{ style: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' } }}
          wrapLongLines={false}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  )
}

export default function MarkdownMessage({ content }) {
  return (
    <div className="markdown text-slate-200">
      <ReactMarkdown
        components={{
          code: MarkdownCode,
          pre: ({ children }) => <>{children}</>,
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
