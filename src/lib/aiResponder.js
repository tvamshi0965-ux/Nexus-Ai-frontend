function titleFor(prompt) {
  return prompt.replace(/\s+/g, ' ').trim().slice(0, 58) || 'New conversation'
}

function codeResponse(prompt) {
  return `Here’s a clean, production-minded React implementation for **${titleFor(prompt)}**.

## Recommended approach

- Keep state local until the interaction becomes reusable.
- Separate presentation from async behavior so the UI stays responsive.
- Use semantic markup and keyboard-friendly controls.

## Example

\`\`\`jsx
import { useState } from 'react'

export function DemoFeature() {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState('idle')

  async function handleSubmit(event) {
    event.preventDefault()
    if (!value.trim()) return

    setStatus('loading')
    try {
      const result = await window.demoApi.submit(value)
      setStatus(result.ok ? 'success' : 'error')
    } catch {
      setStatus('error')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-4">
      <label htmlFor="demo-input" className="text-sm font-medium">
        Enter a value
      </label>
      <input
        id="demo-input"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2"
      />
      <button
        type="submit"
        disabled={status === 'loading'}
        className="mt-3 rounded-xl bg-violet-500 px-4 py-2 text-sm font-semibold"
      >
        {status === 'loading' ? 'Working…' : 'Submit'}
      </button>
    </form>
  )
}
\`\`\`

## Why this works

| Concern | Implementation detail |
| --- | --- |
| Responsiveness | Async work never blocks rendering |
| Accessibility | Label is programmatically connected |
| Maintainability | State transitions are explicit and easy to test |
| Visual polish | Glass styling can be replaced with your design tokens |

Would you like me to adapt this to TypeScript, add validation, or wire it to a real endpoint?`
}

function designResponse(prompt) {
  return `A premium interface for **${titleFor(prompt)}** should feel calm, precise, and alive.

## Design principles

- Use a deep navy/black canvas with translucent surfaces.
- Let violet, blue, and cyan gradients create focal points.
- Animate state changes, not decoration.
- Keep typography airy and hierarchy obvious.
- Add motion only where it explains interaction.

## Suggested composition

1. **Ambient layer:** slow aurora gradients and sparse floating particles.
2. **Navigation layer:** collapsible glass sidebar with clear active states.
3. **Content layer:** generous whitespace, soft borders, and restrained glow.
4. **Interaction layer:** micro-animations for hover, press, loading, and success.

## Motion system

- Page transitions: 240–360ms with subtle opacity and vertical movement.
- Buttons: scale down on press, glow on hover.
- Lists: staggered entrance, no layout jumps.
- AI output: progressive reveal with a blinking cursor.
- Reduced-motion preference: disable decorative loops.

If you want, I can turn this into a design spec with exact spacing, color tokens, and component states.`
}

function productivityResponse(prompt) {
  return `Here’s a practical way to approach **${titleFor(prompt)}**.

## Quick plan

- Define the desired outcome in one sentence.
- Break the work into the smallest verifiable steps.
- Remove ambiguity before adding complexity.
- Validate the result with real usage, not assumptions.

## Operating loop

\`\`\`text
Observe → Clarify → Act → Verify → Improve
\`\`\`

## Priorities

1. **Clarity:** make the next action obvious.
2. **Speed:** reduce friction in the primary path.
3. **Trust:** show progress, errors, and confirmations clearly.
4. **Delight:** add personality after the core flow works.

A strong result usually comes from iteration rather than a perfect first draft. Want me to create a checklist, draft, or step-by-step execution plan for your specific goal?`
}

export function generateAIResponse(prompt, style = 'balanced') {
  const response = buildAIResponse(prompt)

  if (style === 'friendly') {
    return `${response}\n\n*I kept the tone warm and approachable—tell me if you want it more formal or more concise.*`
  }

  if (style === 'technical') {
    return `${response}\n\n### Technical notes\n\n- Validate inputs at the system boundary before processing.\n- Keep asynchronous state transitions explicit and testable.\n- Prefer accessible semantics and graceful failure states.\n- Instrument the primary path before optimizing secondary details.`
  }

  return response
}

function buildAIResponse(prompt) {
  const text = prompt.toLowerCase()

  if (/\b(hi|hello|hey|good morning|good afternoon)\b/.test(text)) {
    return `Hello — I’m Nexus, your AI copilot.

I can help you **write, plan, code, analyze, brainstorm, and refine ideas**. Tell me what you’re working on, and I’ll give you a clear, useful response.

Some good places to start:

- “Explain quantum computing like I’m new to it”
- “Write a React component for a pricing card”
- “Help me plan a product launch”
- “Turn these rough notes into polished copy”`
  }

  if (/(code|react|javascript|typescript|component|function|bug|api|css|html|python|sql)/.test(text)) {
    return codeResponse(prompt)
  }

  if (/(design|ui|ux|glassmorphism|landing page|website|interface|color|typography)/.test(text)) {
    return designResponse(prompt)
  }

  if (/(plan|strategy|productivity|goal|project|launch|steps|checklist|workflow)/.test(text)) {
    return productivityResponse(prompt)
  }

  return `I’ve reviewed **${titleFor(prompt)}** and distilled it into a useful response.

## What matters most

- Start with the outcome you want, not the tool you’re using.
- Reduce the problem to its core constraints: audience, time, resources, and quality bar.
- Choose the simplest approach that can produce a credible result.
- Build feedback into the process so the result improves quickly.

## Recommended next step

Give me one of these details and I’ll make the response more specific:

- Your target audience
- The format you need
- Constraints or deadlines
- An example of the style you prefer

For now, the safest strategy is to ship a focused first version, gather signal, then iterate with purpose.`
}
